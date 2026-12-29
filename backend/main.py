from __future__ import annotations

import logging
import time
import uuid
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.ai_service import analyze_notice_with_gemini
from backend.config import Settings, get_settings
from backend.knowledge_base import list_schemes
from backend.samples import list_synthetic_samples
from backend.schemas import AnalyzeResponse, Language
from backend.security import InMemoryRateLimiter, detect_file_type, sanitize_untrusted_text

logging.basicConfig(
    level=logging.INFO,
    format='{"ts":"%(asctime)s","level":"%(levelname)s","msg":%(message)s}',
)
logger = logging.getLogger("jansahay")

settings = get_settings()
rate_limiter = InMemoryRateLimiter(max_requests=settings.rate_limit_per_minute)

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    docs_url="/api/docs",
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/health")
def health(cfg: Settings = Depends(get_settings)):
    return {
        "status": "ok",
        "service": cfg.app_name,
        "version": cfg.app_version,
        "ai_auth_mode": cfg.ai_auth_mode,
        "ai_configured": cfg.ai_configured,
        "gemini_model_set": bool(cfg.gemini_model),
        "max_upload_mb": round(cfg.max_upload_bytes / (1024 * 1024), 2),
        "storage_mode": "stateless_memory_only",
    }


@app.get("/api/schemes")
def get_schemes():
    return {
        "schemes": [s.model_dump() for s in list_schemes()],
        "samples": [s.model_dump() for s in list_synthetic_samples()],
    }


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(
    request: Request,
    language: Language = Form("en"),
    scheme: Optional[str] = Form(None),
    rejection_text: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    cfg: Settings = Depends(get_settings),
):
    request_id = uuid.uuid4().hex[:12]
    started = time.monotonic()

    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip)

    cleaned_text = sanitize_untrusted_text(rejection_text or "", cfg.max_text_chars)
    file_bytes: Optional[bytes] = None
    file_mime: Optional[str] = None

    if file is not None and file.filename:
        # Read strictly up to max_upload_bytes + 1 so oversized uploads cannot exhaust memory.
        raw = await file.read(cfg.max_upload_bytes + 1)
        if len(raw) > cfg.max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"File exceeds the {cfg.max_upload_bytes // (1024 * 1024)} MB maximum size limit.",
            )
        _, file_mime = detect_file_type(file.filename, raw)
        file_bytes = raw
        await file.close()

    if not cleaned_text and not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a PDF/JPG/PNG rejection notice or enter the rejection text manually.",
        )

    scheme_id = scheme.strip() if scheme and scheme.strip() else None

    try:
        result = analyze_notice_with_gemini(
            request_id=request_id,
            settings=cfg,
            language=language,
            scheme_id=scheme_id,
            rejection_text=cleaned_text,
            file_bytes=file_bytes,
            file_mime=file_mime,
        )
        duration_ms = round((time.monotonic() - started) * 1000)
        # Never log PII, filename, or document contents.
        logger.info(
            f'"analyze_ok request_id={request_id} scheme={scheme_id or "none"} '
            f'lang={language} pathway={result.pathway} has_file={bool(file_bytes)} ms={duration_ms}"'
        )
        return result
    except HTTPException as exc:
        duration_ms = round((time.monotonic() - started) * 1000)
        logger.info(
            f'"analyze_err request_id={request_id} status={exc.status_code} '
            f'lang={language} has_file={bool(file_bytes)} ms={duration_ms}"'
        )
        raise


# --- Single-container static frontend serving (used after `npm run build`) ---
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            return JSONResponse(status_code=404, content={"detail": "Not found"})
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file() and FRONTEND_DIST in candidate.resolve().parents:
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Tuple

from fastapi import HTTPException, status

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_MIME_BY_EXT = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
}


def detect_file_type(filename: str, content: bytes) -> Tuple[str, str]:
    """Validate extension and magic bytes. Returns (normalized_ext, safe_mime_type)."""
    lower_name = (filename or "").strip().lower()
    ext = ""
    for candidate in ALLOWED_EXTENSIONS:
        if lower_name.endswith(candidate):
            ext = candidate
            break
    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Upload a PDF, JPG, JPEG, or PNG file.",
        )

    if len(content) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty or corrupted.",
        )

    # Verify actual file signature (magic bytes) rather than trusting browser MIME headers.
    is_pdf = content.startswith(b"%PDF-")
    is_jpeg = content.startswith(b"\xff\xd8\xff")
    is_png = content.startswith(b"\x89PNG\r\n\x1a\n")

    if ext == ".pdf":
        if not is_pdf:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File extension is .pdf, but file contents are not a valid PDF.",
            )
        if b"/Encrypt" in content[:65536]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password-protected PDFs cannot be analyzed. Upload an unlocked copy or paste the text.",
            )
    elif ext in {".jpg", ".jpeg"} and not is_jpeg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File extension is JPG/JPEG, but file contents are not a valid JPEG image.",
        )
    elif ext == ".png" and not is_png:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File extension is .png, but file contents are not a valid PNG image.",
        )

    return ext, ALLOWED_MIME_BY_EXT[ext]


def sanitize_untrusted_text(text: str, max_chars: int) -> str:
    """Trim null bytes/control chars and enforce max length for pasted text."""
    cleaned = text.replace("\x00", "").strip()
    if len(cleaned) > max_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Manual text exceeds the {max_chars} character limit.",
        )
    return cleaned


class InMemoryRateLimiter:
    """Simple per-IP sliding-window limiter suitable for single-container MVP cost control."""

    def __init__(self, max_requests: int, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many analysis requests. Please wait a minute and try again.",
                )
            bucket.append(now)

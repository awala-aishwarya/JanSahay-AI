from __future__ import annotations

import json
import logging
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from backend.config import Settings, get_settings
from backend.knowledge_base import get_verified_sources_by_ids
from backend.main import app, rate_limiter

client = TestClient(app)


def _reset_rate_limiter() -> None:
    rate_limiter._hits.clear()


def _valid_mock_payload(**overrides) -> dict:
    base = {
        "document_readable": True,
        "detected_scheme": "Telangana ePASS",
        "pathway": "defective_self_rectification",
        "confidence": "high",
        "rejection_reason_short": "Expired Income Certificate",
        "simple_explanation": "Your uploaded Income Certificate is out of date.",
        "extracted_facts": [
            {
                "field": "Status",
                "value": "Defective",
                "evidence_quote": "Status: Defective / Shortfall Raised",
            }
        ],
        "missing_documents": [
            {
                "name": "Valid MeeSeva Income Certificate",
                "source_type": "extracted",
                "notes": "Issued for the current academic year.",
            }
        ],
        "recovery_steps": [
            {
                "order": 1,
                "title": "Re-upload certificate",
                "action": "Sign in to Candidate Login and upload the renewed certificate.",
                "actor": "Applicant",
                "basis": "verified_rule",
            }
        ],
        "checklist": [
            {"id": "chk-1", "label": "Obtain valid MeeSeva Income Certificate", "required": True}
        ],
        "grievance_draft": {"needed": False, "subject": "", "body": ""},
        "referenced_source_ids": ["telangana-epass-main", "invented-id-must-be-stripped"],
        "uncertainties": ["Exact edit window closing date is not stated in the notice."],
        "prompt_injection_detected": False,
    }
    base.update(overrides)
    return base


def _configured_settings() -> Settings:
    return Settings(
        ai_auth_mode="gemini_api_key",
        gemini_api_key="SECRET_KEY_NEVER_LEAK_ME",
        gemini_model="gemini-4-neon",
        thinking_level="low",
        max_output_tokens=4096,
    )


def test_health_endpoint_does_not_leak_secrets():
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["storage_mode"] == "stateless_memory_only"
    assert body["max_upload_mb"] == 10.0
    raw_lower = json.dumps(body).lower()
    assert "aiza" not in raw_lower
    assert "gemini_api_key" not in body  # mode string only, never a field key holding a secret
    assert "secret" not in raw_lower


def test_schemes_endpoint_returns_verified_sources_and_samples():
    resp = client.get("/api/schemes")
    assert resp.status_code == 200
    body = resp.json()
    ids = {s["id"] for s in body["schemes"]}
    assert "telangana_epass" in ids
    assert "nsp" in ids
    assert len(body["samples"]) >= 3
    for sample in body["samples"]:
        assert sample["synthetic"] is True


def test_analyze_rejects_empty_input():
    _reset_rate_limiter()
    resp = client.post("/api/analyze", data={"language": "en"})
    assert resp.status_code == 400


def test_analyze_rejects_unsupported_file_extension():
    _reset_rate_limiter()
    resp = client.post(
        "/api/analyze",
        data={"language": "en"},
        files={"file": ("script.exe", b"MZ\x90\x00\x03\x00\x00\x00", "application/octet-stream")},
    )
    assert resp.status_code == 400
    assert "Unsupported file type" in resp.json()["detail"]


def test_analyze_rejects_spoofed_pdf_magic_bytes():
    _reset_rate_limiter()
    resp = client.post(
        "/api/analyze",
        data={"language": "en", "scheme": "telangana_epass"},
        files={"file": ("fake.pdf", b"not a real pdf header", "application/pdf")},
    )
    assert resp.status_code == 400
    assert "not a valid PDF" in resp.json()["detail"]


def test_analyze_rejects_corrupted_empty_pdf():
    _reset_rate_limiter()
    resp = client.post(
        "/api/analyze",
        data={"language": "en"},
        files={"file": ("tiny.pdf", b"%PDF", "application/pdf")},
    )
    assert resp.status_code == 400


def test_analyze_rejects_encrypted_pdf():
    _reset_rate_limiter()
    encrypted = b"%PDF-1.4\n1 0 obj << /Encrypt 2 0 R >> endobj\n"
    resp = client.post(
        "/api/analyze",
        data={"language": "en"},
        files={"file": ("locked.pdf", encrypted, "application/pdf")},
    )
    assert resp.status_code == 400
    assert "Password-protected" in resp.json()["detail"]


def test_analyze_rejects_oversized_file():
    _reset_rate_limiter()
    oversized = b"%PDF-1.4\n" + (b"0" * (10 * 1024 * 1024 + 10))
    resp = client.post(
        "/api/analyze",
        data={"language": "en"},
        files={"file": ("huge.pdf", oversized, "application/pdf")},
    )
    assert resp.status_code == 413


def test_analyze_rejects_invalid_language():
    _reset_rate_limiter()
    resp = client.post(
        "/api/analyze",
        data={"language": "xx", "rejection_text": "Status: Rejected"},
    )
    assert resp.status_code == 422


def test_analyze_rejects_excessively_long_text():
    _reset_rate_limiter()
    resp = client.post(
        "/api/analyze",
        data={"language": "en", "rejection_text": "A" * 12005},
    )
    assert resp.status_code == 400
    assert "character limit" in resp.json()["detail"]


def test_analyze_returns_503_when_ai_not_configured():
    _reset_rate_limiter()
    unconfigured = Settings(gemini_model="", gemini_api_key="", ai_auth_mode="gemini_api_key")
    app.dependency_overrides[get_settings] = lambda: unconfigured
    try:
        resp = client.post(
            "/api/analyze",
            data={"language": "en", "rejection_text": "Status: Defective income certificate."},
        )
        assert resp.status_code == 503
        assert "GEMINI_MODEL" in resp.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_rate_limiter_returns_429_after_limit():
    _reset_rate_limiter()
    unconfigured = Settings(gemini_model="", gemini_api_key="", ai_auth_mode="gemini_api_key")
    app.dependency_overrides[get_settings] = lambda: unconfigured
    try:
        original_max = rate_limiter.max_requests
        rate_limiter.max_requests = 2
        try:
            r1 = client.post("/api/analyze", data={"language": "en", "rejection_text": "x"})
            r2 = client.post("/api/analyze", data={"language": "en", "rejection_text": "x"})
            r3 = client.post("/api/analyze", data={"language": "en", "rejection_text": "x"})
            assert r1.status_code == 503
            assert r2.status_code == 503
            assert r3.status_code == 429
        finally:
            rate_limiter.max_requests = original_max
            _reset_rate_limiter()
    finally:
        app.dependency_overrides.clear()


def test_knowledge_base_strips_unverified_source_ids():
    sources = get_verified_sources_by_ids(
        ["telangana-epass-main", "fake-hallucinated-url-id"],
        scheme_id="telangana_epass",
    )
    assert len(sources) == 1
    assert sources[0].url == "https://telanganaepass.cgg.gov.in"


def test_analyze_handles_upstream_timeout_safely():
    _reset_rate_limiter()
    mock_client = MagicMock()
    mock_client.interactions.create.side_effect = TimeoutError("upstream timeout with SECRET_KEY_NEVER_LEAK_ME")
    app.dependency_overrides[get_settings] = _configured_settings
    try:
        with patch("backend.ai_service.genai.Client", return_value=mock_client):
            resp = client.post(
                "/api/analyze",
                data={"language": "en", "rejection_text": "Status: Defective"},
            )
        assert resp.status_code == 502
        assert "SECRET_KEY_NEVER_LEAK_ME" not in resp.text
    finally:
        app.dependency_overrides.clear()


def test_analyze_handles_incomplete_gemini_response():
    _reset_rate_limiter()
    mock_client = MagicMock()
    mock_client.interactions.create.return_value = SimpleNamespace(
        status="incomplete",
        output_text="",
    )
    app.dependency_overrides[get_settings] = _configured_settings
    try:
        with patch("backend.ai_service.genai.Client", return_value=mock_client):
            resp = client.post(
                "/api/analyze",
                data={"language": "en", "rejection_text": "Status: Defective"},
            )
        assert resp.status_code == 502
        assert "output token limit" in resp.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_analyze_handles_invalid_structured_json():
    _reset_rate_limiter()
    mock_client = MagicMock()
    mock_client.interactions.create.return_value = SimpleNamespace(
        status="completed",
        output_text="{not-valid-json",
    )
    app.dependency_overrides[get_settings] = _configured_settings
    try:
        with patch("backend.ai_service.genai.Client", return_value=mock_client):
            resp = client.post(
                "/api/analyze",
                data={"language": "en", "rejection_text": "Status: Defective"},
            )
        assert resp.status_code == 502
        assert "could not be validated" in resp.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_analyze_structured_output_and_non_pii_logging(caplog):
    _reset_rate_limiter()
    mock_client = MagicMock()
    mock_client.interactions.create.return_value = SimpleNamespace(
        status="completed",
        output_text=json.dumps(_valid_mock_payload()),
    )
    sensitive_aadhaar = "9999-8888-7777"
    app.dependency_overrides[get_settings] = _configured_settings
    try:
        with caplog.at_level(logging.INFO, logger="jansahay"):
            with patch("backend.ai_service.genai.Client", return_value=mock_client):
                resp = client.post(
                    "/api/analyze",
                    data={
                        "language": "en",
                        "scheme": "telangana_epass",
                        "rejection_text": f"Status: Defective / Shortfall Raised. Aadhaar {sensitive_aadhaar}",
                    },
                )
        assert resp.status_code == 200
        body = resp.json()
        assert body["pathway"] == "defective_self_rectification"
        assert len(body["official_sources"]) == 1
        assert body["official_sources"][0]["id"] == "telangana-epass-main"
        kwargs = mock_client.interactions.create.call_args.kwargs
        assert kwargs["store"] is False
        assert kwargs["generation_config"]["thinking_level"] == "low"
        # Ensure PII and secrets are never written to application logs
        assert sensitive_aadhaar not in caplog.text
        assert "SECRET_KEY_NEVER_LEAK_ME" not in caplog.text
    finally:
        app.dependency_overrides.clear()


def test_frontend_dist_contains_no_api_key_strings():
    dist_dir = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
    if not dist_dir.exists():
        return
    for asset in dist_dir.rglob("*.js"):
        content = asset.read_text(encoding="utf-8", errors="ignore")
        assert "AIza" not in content
        assert "GEMINI_API_KEY" not in content

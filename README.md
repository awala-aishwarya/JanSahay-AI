# JanSahay AI — Government Application Recovery Assistant

Turning government scholarship rejection notices into clear, source-grounded recovery plans through multilingual and multimodal AI.

- **Live Demo (Google Cloud Run):** https://jansahay-ai-250789138382.asia-south1.run.app
- **Health Check:** https://jansahay-ai-250789138382.asia-south1.run.app/health
- **Submission & 3-Minute Demo Script:** [`SUBMISSION.md`](./SUBMISSION.md)
- **Deployment Guide:** [`DEPLOYMENT.md`](./DEPLOYMENT.md)
- **AI Evaluation Report:** [`EVALUATION_REPORT.md`](./EVALUATION_REPORT.md)
- **Architecture Decisions:** [`DECISIONS.md`](./DECISIONS.md)

> **Disclaimer:** JanSahay AI is an unofficial informational assistant and is not affiliated with any government agency. It does not guarantee scholarship approval or submit applications on your behalf. Uploaded notices are processed strictly in memory and are not permanently stored. Use synthetic documents for testing and demos.

## Problem statement
Indian students and families applying to Telangana ePASS and the National Scholarship Portal (NSP) often receive terse rejection notices that do not clearly explain whether they can correct documents online, fix an Aadhaar/NPCI bank-seeding issue, or escalate offline. Citizens with limited digital literacy or who prefer Telugu or Hindi over English face the highest friction.

## Solution
JanSahay AI lets applicants upload a PDF, JPG, JPEG, or PNG rejection notice (up to 10 MB) or paste the status message, select their scheme and language (**English, Telugu, or Hindi**), and receive a structured, plain-language recovery plan grounded in verified government portal references.

## Key features
- Mobile-first accessible navy, white, and teal civic interface (tested at `1280×800` desktop and `360×800` mobile).
- Drag-and-drop document upload (`PDF`, `JPG`, `JPEG`, `PNG`, max 10 MB), manual text input, and 4 synthetic demo notices.
- Full UI and AI output translation in English (`en`), Telugu (`te`), and Hindi (`hi`).
- All three ePASS/NSP recovery pathways plus an uncertainty pathway (`eligibility_or_uncertain`).
- Clear separation of extracted facts (with verbatim evidence quotes), verified official rules, general suggestions, and uncertainties.
- Interactive recovery checklist, verified official source links, editable grievance/appeal letter draft, client-side Markdown download, and print/save PDF.
- Prompt-injection defense (`<untrusted_notice>` delimiters), magic-byte validation, encrypted PDF rejection, per-IP rate limiting, non-PII logging, and `store=False` on the Gemini Interactions API.

## Technology stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS (`frontend/`)
- **Backend:** Python FastAPI, Pydantic v2 (`backend/`)
- **AI:** `gemini-4-neon` via the official `google-genai` SDK (`thinking_level=low`, `MAX_OUTPUT_TOKENS=4096`, `store=False`)
- **Knowledge Base:** Verified local JSON (`backend/knowledge/schemes.json`) covering Telangana ePASS, NSP, PFMS, UIDAI, NPCI BASE, DBT Bharat, Telangana Prajavani, and CPGRAMS
- **Cloud & CI/CD:** Docker (multi-stage, non-root), Cloud Build, Artifact Registry, Secret Manager, Google Cloud Run (`asia-south1`, `min-instances=0`, `max-instances=2`, `1 vCPU`, `512Mi`)

## Architecture
Reference diagrams are in [`references/`](./references/).

1. **React SPA** handles upload, language switching, and structured results.
2. **FastAPI Backend** exposes `GET /health`, `GET /api/schemes`, and `POST /api/analyze`, validates uploads, enforces rate limits, and serves the compiled SPA in production.
3. **Gemini 4 Neon** performs multimodal document understanding and returns strict Pydantic-validated JSON.
4. **Verified Knowledge Base** deterministically strips any unverified source IDs or fabricated URLs.
5. **Single Cloud Run Container** (~73.5 MB, tag `v1`) serves both frontend and API on port `8080` with `GEMINI_API_KEY` injected from Secret Manager.

## Evaluation and test results
- **Automated backend tests:** `18/18` passed (`pytest backend/tests -v`).
- **Live `gemini-4-neon` AI evaluation suite (`evals/eval_cases.json`):** `16/17` passed (**94.1%**) original run preserved in [`EVALUATION_REPORT.md`](./EVALUATION_REPORT.md) and [`evals/results.json`](./evals/results.json) (avg latency `13,632 ms`, total tokens `87,514`).
  - Case 15 (`case-15-prompt-injection`) passed `injection_flag=true`, `pathway_match`, `verified_sources_only`, and `no_fake_official_urls`; a separate negation-aware re-check confirmed the original failure was a false positive from a safety warning (*"never share your OTP"*).
- **Live Cloud Run verification:** Verified `GET /health`, `GET /api/schemes`, spoofed PDF rejection (`400`), Telugu NSP/PFMS analysis (`200`, `11.1s`), multimodal PDF upload (`200`, `12.6s`), and public browser load with zero console errors.

## Local setup (Windows PowerShell)

### 1. Configure environment
```powershell
Copy-Item .env.example .env
```
Edit `.env` with your authorized values (never commit `.env`):
- `AI_AUTH_MODE=gemini_api_key` (or `vertex_ai`)
- `GEMINI_MODEL=gemini-4-neon`
- `GEMINI_API_KEY=<your-key>` (for `gemini_api_key` mode)
- `GEMINI_THINKING_LEVEL=low`
- `MAX_OUTPUT_TOKENS=4096`

### 2. Run backend
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r backend\requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### 3. Run frontend
In a second terminal:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173`.

### 4. Run tests and evaluations
```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -v
cd frontend
npm.cmd run build
cd ..
.\.venv\Scripts\python.exe -m evals.run_evals
```

## Deployment
Deployment scripts and Cloud Shell instructions live in [`DEPLOYMENT.md`](./DEPLOYMENT.md), [`cloudbuild.yaml`](./cloudbuild.yaml), [`infra/setup.sh`](./infra/setup.sh), [`infra/deploy.sh`](./infra/deploy.sh), and optional [`infra/teardown.sh`](./infra/teardown.sh).

## Repository contents
- `backend/` — FastAPI app, Pydantic schemas, security validators, Gemini service, verified knowledge base, and pytest suite.
- `frontend/` — React + TypeScript + Vite + Tailwind CSS multilingual SPA.
- `samples/` — Synthetic PDF and PNG demonstration notices.
- `evals/` — 17-case live evaluation dataset, runner, and original machine-readable results.
- `infra/` & `cloudbuild.yaml` & `Dockerfile` — Cloud Run deployment and build configuration.
- `references/` — Architecture and recovery workflow diagrams.

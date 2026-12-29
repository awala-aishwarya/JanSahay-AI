# JanSahay AI — Hackathon Submission Guide

## Live application
- **URL**: https://jansahay-ai-250789138382.asia-south1.run.app
- **Health endpoint**: https://jansahay-ai-250789138382.asia-south1.run.app/health
- **Project**: `gemini-sprints26hyd-1317` (Cloud Run, `asia-south1`, revision `jansahay-ai-00001-jwt`)

## One-line pitch
Turning government scholarship rejection notices into clear, source-grounded recovery plans through multilingual and multimodal AI.

## Project description
Indian students and families applying for Telangana ePASS and National Scholarship Portal (NSP) scholarships frequently receive terse rejection notices that do not explain whether they can fix documents online, resolve a bank/NPCI DBT seeding issue, or escalate offline. JanSahay AI lets citizens upload a PDF/JPG/PNG rejection notice or paste the status message and receive a plain-language explanation, verbatim extracted evidence, missing document list, verified official portal links, interactive checklist, and editable grievance draft in **English, Telugu, or Hindi**.

## Feature summary
- Responsive, mobile-first civic interface (navy, white, and teal) tested down to `360px`.
- Drag-and-drop multimodal uploads (`PDF`, `JPG`, `JPEG`, `PNG`, max 10 MB) + manual text input + 4 synthetic demo notices.
- Full English, Telugu, and Hindi UI and AI output using **Gemini 4 Neon** (`store=False`, `thinking_level=low`, `MAX_OUTPUT_TOKENS=4096`).
- All three recovery pathways from the ePASS/NSP workflow diagram plus an uncertainty pathway (`eligibility_or_uncertain`).
- Strict grounding against verified government sources (`backend/knowledge/schemes.json`: Telangana ePASS, NSP, PFMS, UIDAI, NPCI BASE, DBT Bharat, Telangana Prajavani, CPGRAMS).
- Clear visual badges separating extracted facts, verified official rules, general suggestions, and uncertainties.
- Interactive checklist, editable grievance/appeal letter draft, copy button, client-side Markdown download, and print/save PDF.
- Security & privacy: Secret Manager for `GEMINI_API_KEY`, least-privilege `jansahay-run-sa`, magic-byte and encrypted-PDF checks, rate limiting, prompt-injection delimiters, non-PII logging, and zero persistent storage of uploaded documents.

## Verified quality & evaluation snapshot
- **Backend automated tests**: `18/18` passed (`pytest backend/tests -v`).
- **Live `gemini-4-neon` AI evaluation**: `16/17` (`94.1%`) original run preserved in [`EVALUATION_REPORT.md`](./EVALUATION_REPORT.md) and [`evals/results.json`](./evals/results.json). Case 15 (`case-15-prompt-injection`) was confirmed via separate negation-aware re-check as a false positive triggered by a legitimate safety warning (*"never share your OTP"*).
- **Container image**: `~73.5 MB` (Cloud Build duration `1m 50s`, tag `v1`).

## Architecture summary
1. **React + TypeScript + Vite + Tailwind CSS SPA** (compiled static assets served by FastAPI).
2. **Python FastAPI backend** (`GET /health`, `GET /api/schemes`, `POST /api/analyze`).
3. **Gemini 4 Neon** via official `google-genai` SDK (`store=False`, structured Pydantic JSON schema).
4. **Local verified JSON knowledge base** (`backend/knowledge/schemes.json`) deterministically stripping unverified URLs.
5. **Single Cloud Run service** (`asia-south1`, `min-instances=0`, `max-instances=2`, `1 vCPU`, `512Mi`, `timeout=120s`, Secret Manager v2).

Reference diagrams: [`references/application-architecture.jpg`](./references/application-architecture.jpg) and [`references/recovery-workflow-diagram.png`](./references/recovery-workflow-diagram.png).

## 3-minute demonstration script
1. **0:00–0:25 — Problem**: Show the live Cloud Run URL and explain how terse ePASS/NSP rejection notices leave students unsure whether to edit online, fix NPCI seeding, or escalate offline. Point out the **Unofficial Informational Service** badge and stateless privacy notice.
2. **0:25–1:00 — Multilingual UI**: Toggle English → Telugu (`తెలుగు`) → Hindi (`हिन्दी`) to show full script readability and mobile-ready civic design.
3. **1:00–1:45 — Live Recovery Analysis (Shortfall / Edit Window)**: Load the synthetic Telangana ePASS defective income certificate notice (or upload `samples/synthetic_epass_shortfall.pdf`). Click **Analyze Rejection Notice**. Walk through the pathway banner, extracted verbatim evidence quotes, missing documents, verified official URLs, interactive checklist (check items live), and explicit uncertainty about the missing deadline.
4. **1:45–2:25 — Escalation & Grievance Draft**: Load the synthetic **Formally Rejected (Edit Locked)** notice. Show the offline escalation pathway (`Principal → DWO → Prajavani / CPGRAMS`) and the editable grievance letter draft with **Copy draft** and **Download Report (.md)**.
5. **2:25–3:00 — Safety, Grounding & Cloud Run**: Briefly mention prompt-injection defense (`store=False`, `<untrusted_notice>` delimiters, zero fabricated URLs), `18/18` pytest + `16/17` live AI evals, `~73.5 MB` single Cloud Run container scaling to zero, and Secret Manager security.

## Monitoring commands (Cloud Shell)
```bash
export PROJECT_ID="gemini-sprints26hyd-1317"
export REGION="asia-south1"

# Tail or read recent Cloud Run logs
gcloud run services logs read jansahay-ai --region="${REGION}" --project="${PROJECT_ID}" --limit=50 --quiet

# Check service readiness and URL
gcloud run services describe jansahay-ai --region="${REGION}" --project="${PROJECT_ID}" --format="yaml(status.conditions,status.traffic,status.url)" --quiet

# Check active Secret Manager versions (metadata only, never prints secret)
gcloud secrets versions list jansahay-gemini-api-key --project="${PROJECT_ID}" --format="table(name,state,createTime)" --limit=10 --quiet
```

## Cost-control recommendations
- Keep `min-instances=0` and `max-instances=2` on Cloud Run to stay inside the free tier when idle.
- Keep `GEMINI_THINKING_LEVEL=low`, `MAX_OUTPUT_TOKENS=4096`, and `RATE_LIMIT_PER_MINUTE=15`.
- Periodically prune old Artifact Registry tags so total image storage stays below `0.5 GB` (`v1` is only `~73.5 MB`).
- Monitor Cloud Billing / API usage dashboards regularly (budget alerts notify; they do not hard-cap spending).
- Optional teardown script (do **not** run until after judging/demo): [`infra/teardown.sh`](./infra/teardown.sh).

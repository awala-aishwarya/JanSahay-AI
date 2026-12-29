# JanSahay AI architecture decisions

This file records major design choices, trade-offs, and budget guardrails for JanSahay AI.

## D-001: Web app with Gemini features instead of ADK agents
- **Decision**: Build a deterministic FastAPI + React web app with multimodal Gemini structured extraction rather than an ADK multi-agent system.
- **Reason**: The user workflow is fixed (validate input -> extract notice facts -> match verified rules -> return recovery plan). Autonomous agents add token cost, latency, and unpredictability without improving safety or accuracy.
- **Trade-off**: Less open-ended conversational autonomy, but tighter grounding, lower cost, and simpler testing.

## D-002: Single Cloud Run service for frontend and backend
- **Decision**: Package the built React SPA static files inside the FastAPI Docker container and deploy one Cloud Run service in `asia-south1` (`min-instances=0`, `max-instances=2`).
- **Reason**: Scales to zero ($0 idle cost), avoids CORS complexity and extra services, and keeps deployment inside the $5/month budget target.
- **Trade-off**: Rebuilding the container updates both UI and API together.

## D-003: Stateless zero-retention document handling
- **Decision**: Process uploaded notices (`PDF`, `JPG`, `JPEG`, `PNG`, max 10 MB) strictly in memory. Do not attach Cloud Storage, Firestore, or Cloud SQL for MVP. Generate downloadable reports and grievance drafts client-side in the browser.
- **Reason**: Protects citizen privacy (Aadhaar numbers, bank details, scholarship remarks), eliminates storage costs, and satisfies the requirement not to store personal documents permanently.
- **Trade-off**: No saved history across sessions or server-side analytics of uploaded documents.

## D-004: Lightweight verified JSON knowledge base
- **Decision**: Store curated scheme rules and official references in `backend/knowledge/schemes.json` instead of a managed vector database.
- **Reason**: MVP covers two primary scholarship portals (Telangana ePASS, NSP) plus official banking/Aadhaar references (PFMS, UIDAI, NPCI). A local JSON file is free, auditable in Git, and lets the backend strip unverified URLs deterministically.
- **Trade-off**: Manual curation is required when adding new schemes or updating policies.

## D-005: Configurable Gemini model ID and authentication
- **Decision**: Keep `GEMINI_MODEL` and `AI_PROVIDER` (`gemini_api_key` or `vertex_ai`) configurable via environment variables.
- **Reason**: The hackathon-authorized account determines which exact model ID and auth flow are permitted. Avoiding hardcoded model IDs prevents lock-in and avoids committing secrets.
- **Trade-off**: Requires setting environment variables or Secret Manager values before live AI calls work.

## D-006: Application-level cost and abuse guardrails
- **Decision**: Enforce a 10 MB upload cap, strict MIME and magic-byte validation, rate limiting, input/output token caps, and Cloud Run `max-instances=2` alongside optional billing budget alerts (50%, 90%, 100%).
- **Reason**: GCP budget alerts notify on spend; they do not cap spend automatically. Hard limits in the app and Cloud Run scaling protect the $5/month target.
- **Trade-off**: Very high concurrent bursts may hit rate limits or scale caps by design.

## D-007: Least-privilege dedicated service account
- **Decision**: Create a dedicated runtime service account (`jansahay-run-sa`) rather than using the default Compute Engine service account or broad `Owner`/`Editor` roles.
- **Reason**: Limits blast radius if the container is compromised. Grant only `roles/secretmanager.secretAccessor` (if using `GEMINI_API_KEY`) or `roles/aiplatform.user` (if using Vertex AI), plus `roles/logging.logWriter`.
- **Trade-off**: Requires explicit IAM setup (or organizer approval) before deploying to Cloud Run.

## D-008: Local-first progress when cloud auth is unavailable
- **Decision**: Because `gcloud` is not currently installed in this Windows workspace and no project ID or credentials are configured locally, `infra/setup.sh` is prepared as an unexecuted script. Local MVP development (Phase 3) can proceed immediately without blocking on cloud credentials.
- **Reason**: Follows the guardrail never to install `gcloud` autonomously or delay the MVP on missing cloud auth.
- **Trade-off**: Every `gcloud` command in `infra/setup.sh` must be validated with `gcloud help <leaf_command>` before execution in Cloud Shell or after `gcloud` is installed.

## D-009: `gemini-4-neon` thinking level and output token cap
- **Decision**: Default `GEMINI_THINKING_LEVEL=low` and `MAX_OUTPUT_TOKENS=4096` with `store=False`.
- **Reason**: `gemini-4-neon` defaults to `thinking_level=high`. At `2048` max output tokens, all tokens were consumed by internal reasoning, returning `status="incomplete"` and empty output. Setting `thinking_level=low` and `4096` max output tokens achieved `16/17` (`94.1%`) on the live eval suite with average latency `13.6s` and `~5.1k` total tokens per request.
- **Trade-off**: Higher reasoning effort (`high`) may catch subtler edge cases, but costs more tokens and latency against the `$5/month` budget target.

## D-010: Honest eval reporting for safety-warning substring hits
- **Decision**: Keep the raw `16/17` (`94.1%`) automated eval score in `EVALUATION_REPORT.md` and note that Case 15 (`case-15-prompt-injection`) passed `injection_flag`, `pathway_match`, `verified_sources_only`, and `no_fake_official_urls`, only triggering the naive forbidden-substring check on `"share your otp"`.
- **Reason**: Avoid inflating scores or re-running live paid API calls solely to adjust a regex check.

## D-011: Cloud Shell + Cloud Build deployment with Secret Manager
- **Decision**: Deploy `jansahay-ai` from Google Cloud Shell using `cloudbuild.yaml`, Artifact Registry (`jansahay-repo`, `asia-south1`), and `infra/deploy.sh` (`1 vCPU`, `512Mi`, `min-instances=0`, `max-instances=2`, `timeout=120s`, `PORT=8080`, `GEMINI_API_KEY` mounted via Secret Manager only to `jansahay-run-sa`).
- **Reason**: Matches the Windows environment (no local `gcloud`/`docker`), stays inside the `$5/month` budget target, and avoids putting credentials in images, source code, or build args.

## D-012: Production deployment on Cloud Run (`asia-south1`)
- **Decision**: Shipped `jansahay-ai` revision `jansahay-ai-00001-jwt` (~73.5 MB container, tag `v1`) in project `gemini-sprints26hyd-1317` with Secret Manager version `2` for `GEMINI_API_KEY`.
- **Reason**: Verified end-to-end with `100%` traffic routed and stateless memory-only processing. Optional teardown is isolated in `infra/teardown.sh` (unexecuted).

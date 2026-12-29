# JanSahay AI — Cloud Run Deployment Guide (Phase 5)

Because this Windows development laptop does not have `gcloud` or `docker` installed, deploy from **Google Cloud Shell** using **Cloud Build** and **Artifact Registry**.

Do not create a new GCP project, do not link personal billing, and never paste your API key into source files, Docker build args, or chat.

## 1. Locate your assigned project ID & check permissions (Cloud Shell)

Open Google Cloud Shell in your hackathon frictionless account console and run:

```bash
# Discover assigned project(s)
gcloud projects list --limit=20 --format="table(projectId,name)" --quiet

# Export your assigned project ID
export PROJECT_ID="REPLACE_WITH_ASSIGNED_PROJECT_ID"
export REGION="asia-south1"
export SERVICE_NAME="jansahay-ai"

# Verify active account and project access (read-only)
gcloud auth list --format="table(account,status)" --quiet
gcloud projects describe "${PROJECT_ID}" --format="value(projectId,projectNumber)" --quiet
gcloud services list --enabled --project="${PROJECT_ID}" --format="value(config.name)" --limit=50 --quiet
```

## 2. Mandatory syntax validation (before mutating anything)

```bash
gcloud help services enable
gcloud help artifacts repositories create
gcloud help iam service-accounts create
gcloud help projects add-iam-policy-binding
gcloud help secrets create
gcloud help secrets versions add
gcloud help secrets add-iam-policy-binding
gcloud help builds submit
gcloud help run deploy
```

Confirm required flags and check whether `--dry-run` or `--validate-only` is supported in your Cloud Shell `gcloud` version.

## 3. Bootstrap infrastructure (requires your explicit approval)

Run the idempotent bootstrap script from the repo root in Cloud Shell:

```bash
export AI_AUTH_MODE="gemini_api_key"
# Only set BILLING_ACCOUNT_ID if organizers permit budget alerts:
# export BILLING_ACCOUNT_ID="XXXXXX-XXXXXX-XXXXXX"
bash infra/setup.sh
```

What this creates (if missing):
- Enables `run.googleapis.com`, `artifactregistry.googleapis.com`, `cloudbuild.googleapis.com`, `logging.googleapis.com`, `secretmanager.googleapis.com`.
- Creates Artifact Registry Docker repo `jansahay-repo` in `asia-south1`.
- Creates dedicated least-privilege runtime SA `jansahay-run-sa@${PROJECT_ID}.iam.gserviceaccount.com` with `roles/logging.logWriter`.
- Creates Secret Manager secret shell `jansahay-gemini-api-key` and grants `roles/secretmanager.secretAccessor` only to `jansahay-run-sa`.

## 4. Store your authorized Gemini API key in Secret Manager

Run interactively in Cloud Shell (do not save the key in any file or commit it):

```bash
read -rsp "Enter GEMINI_API_KEY: " GEMINI_KEY && echo
printf '%s' "${GEMINI_KEY}" | gcloud secrets versions add jansahay-gemini-api-key \
  --data-file=- \
  --project="${PROJECT_ID}" \
  --quiet
unset GEMINI_KEY
```

## 5. Build and deploy to Cloud Run

```bash
export ALLOW_UNAUTHENTICATED="true"   # use "false" if org policy forbids public access
bash infra/deploy.sh
```

Cloud Run settings applied:
- Service: `jansahay-ai`
- Region: `asia-south1`
- CPU / Memory: `1 vCPU`, `512Mi`
- Scaling: `min-instances=0`, `max-instances=2`
- Timeout: `120s`
- Port: `8080`
- Env vars: `AI_AUTH_MODE=gemini_api_key`, `GEMINI_MODEL=gemini-4-neon`, `GEMINI_THINKING_LEVEL=low`, `MAX_OUTPUT_TOKENS=4096`, `MAX_UPLOAD_BYTES=10485760`, `RATE_LIMIT_PER_MINUTE=15`
- Secret ref: `GEMINI_API_KEY=jansahay-gemini-api-key:latest`

## 6. Estimated monthly cost (target <= $5 USD)
- Cloud Run (`min=0`, `max=2`, 512 MiB, 1 vCPU): **$0.00** (free tier for MVP traffic).
- Artifact Registry (`<0.5 GB` image): **$0.00** (delete old tags periodically).
- Cloud Build (`<120 min/day`): **$0.00**.
- Secret Manager (1 active version): **$0.00**.
- Cloud Logging (`<50 GiB/month`): **$0.00**.
- Gemini 4 Neon API usage (~5k tokens/analysis): depends on hackathon billing/credits; monitor via Cloud Billing / API usage dashboard and keep `RATE_LIMIT_PER_MINUTE=15` and `max-instances=2`.

## 7. Production verification checklist
- [ ] `GET ${SERVICE_URL}/health` returns `status: "ok"`, `ai_configured: true`, `gemini_model_set: true`, `storage_mode: "stateless_memory_only"`.
- [ ] Frontend loads cleanly at `${SERVICE_URL}` with zero console errors.
- [ ] Real `POST /api/analyze` call succeeds using a synthetic notice (English and Telugu/Hindi).
- [ ] Synthetic PDF/PNG upload succeeds (`<=10 MB`) and invalid/oversized files return `400`/`413`.
- [ ] No credentials appear in browser network responses, frontend JS bundle, or Cloud Run logs.
- [ ] Check Cloud Run logs: `gcloud run services logs read jansahay-ai --region=asia-south1 --project="${PROJECT_ID}" --limit=30 --quiet`.

## Actual production deployment (Phase 5 — completed)
- **Project ID**: `gemini-sprints26hyd-1317`
- **Region**: `asia-south1`
- **Service**: `jansahay-ai`
- **Revision**: `jansahay-ai-00001-jwt` (100% traffic)
- **Image tag**: `v1` (~73.5 MB)
- **Cloud Build status**: `SUCCESS` (`1m 50s`)
- **Live URL**: https://jansahay-ai-250789138382.asia-south1.run.app
- **Model**: `gemini-4-neon` (`thinking_level=low`, `MAX_OUTPUT_TOKENS=4096`, `store=False`)
- **Secret Manager**: `jansahay-gemini-api-key` version `2`
- **`GET /health` confirmed**: `status=ok`, `ai_configured=true`, `gemini_model_set=true`, `max_upload_mb=10.0`, `storage_mode=stateless_memory_only`

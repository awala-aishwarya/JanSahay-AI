#!/usr/bin/env bash
# JanSahay AI — Idempotent Google Cloud Bootstrap Script (Phase 2)
#
# IMPORTANT — DO NOT EXECUTE WITHOUT REVIEW:
# 1. This script was authored in a workspace where `gcloud` is NOT installed.
#    Before executing, validate leaf-level command syntax using `gcloud help <command>`
#    inside Google Cloud Shell or a workstation with `gcloud` installed.
# 2. Do NOT create new projects or link personal billing. Use the hackathon-assigned PROJECT_ID.
# 3. Budget alerts (50%, 90%, 100%) are OPTIONAL and only run if BILLING_ACCOUNT_ID is provided
#    and your hackathon account has permission. Budget alerts are notifications, NOT hard caps.
#
# Usage:
#   export PROJECT_ID="your-assigned-hackathon-project-id"
#   export REGION="asia-south1"
#   export AI_AUTH_MODE="gemini_api_key"   # or "vertex_ai"
#   # Optional (only if permitted by organizers):
#   # export BILLING_ACCOUNT_ID="XXXXXX-XXXXXX-XXXXXX"
#   bash infra/setup.sh

set -euo pipefail

# --- Configuration ---
PROJECT_ID="${PROJECT_ID:-}"
REGION="${REGION:-asia-south1}"
SERVICE_NAME="${SERVICE_NAME:-jansahay-ai}"
AR_REPO="${AR_REPO:-jansahay-repo}"
SA_NAME="${SA_NAME:-jansahay-run-sa}"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
SECRET_NAME="${SECRET_NAME:-jansahay-gemini-api-key}"
AI_AUTH_MODE="${AI_AUTH_MODE:-gemini_api_key}" # gemini_api_key | vertex_ai
BUDGET_AMOUNT_USD="${BUDGET_AMOUNT_USD:-5}"
BILLING_ACCOUNT_ID="${BILLING_ACCOUNT_ID:-}"

if [[ -z "${PROJECT_ID}" ]]; then
  echo "ERROR: Set PROJECT_ID to your assigned hackathon Google Cloud project ID."
  echo "Do not create a new project or link personal billing."
  exit 1
fi

echo "==> Targeting project: ${PROJECT_ID}, region: ${REGION}, auth mode: ${AI_AUTH_MODE}"

# 1. Set active project in local gcloud config (non-destructive)
gcloud config set project "${PROJECT_ID}" --quiet

# 2. Verify authentication and project access (read-only)
gcloud projects describe "${PROJECT_ID}" --format="value(projectId,projectNumber)" --quiet

# 3. Enable only the required APIs for the MVP (idempotent)
# Note: Skip aiplatform.googleapis.com unless using Vertex AI mode.
APIS=(
  "run.googleapis.com"
  "artifactregistry.googleapis.com"
  "cloudbuild.googleapis.com"
  "logging.googleapis.com"
)
if [[ "${AI_AUTH_MODE}" == "gemini_api_key" ]]; then
  APIS+=("secretmanager.googleapis.com")
elif [[ "${AI_AUTH_MODE}" == "vertex_ai" ]]; then
  APIS+=("aiplatform.googleapis.com")
else
  echo "ERROR: AI_AUTH_MODE must be 'gemini_api_key' or 'vertex_ai'."
  exit 1
fi

# Enable APIs in one call (requires Service Usage Admin / project permission)
gcloud services enable "${APIS[@]}" --project="${PROJECT_ID}" --quiet

# 4. Create Artifact Registry Docker repository in asia-south1 (idempotent)
if ! gcloud artifacts repositories describe "${AR_REPO}" \
  --location="${REGION}" \
  --project="${PROJECT_ID}" \
  --quiet >/dev/null 2>&1; then
  gcloud artifacts repositories create "${AR_REPO}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="JanSahay AI container images" \
    --project="${PROJECT_ID}" \
    --quiet
else
  echo "==> Artifact Registry repository '${AR_REPO}' already exists."
fi

# 5. Create dedicated least-privilege runtime service account (idempotent)
if ! gcloud iam service-accounts describe "${SA_EMAIL}" \
  --project="${PROJECT_ID}" \
  --quiet >/dev/null 2>&1; then
  gcloud iam service-accounts create "${SA_NAME}" \
    --display-name="JanSahay AI Cloud Run runtime" \
    --project="${PROJECT_ID}" \
    --quiet
else
  echo "==> Service account '${SA_EMAIL}' already exists."
fi

# 6. Grant minimal runtime roles (never Owner or Editor)
# Allow writing structured non-PII logs to Cloud Logging
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${SA_EMAIL}" \
  --role="roles/logging.logWriter" \
  --condition=None \
  --quiet

if [[ "${AI_AUTH_MODE}" == "vertex_ai" ]]; then
  # Allow invoking Vertex AI models via ADC (no API key required)
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/aiplatform.user" \
    --condition=None \
    --quiet
else
  # Create Secret Manager secret shell only if it does not exist (no secret value committed)
  if ! gcloud secrets describe "${SECRET_NAME}" \
    --project="${PROJECT_ID}" \
    --quiet >/dev/null 2>&1; then
    gcloud secrets create "${SECRET_NAME}" \
      --replication-policy="automatic" \
      --project="${PROJECT_ID}" \
      --quiet
    echo "==> Secret '${SECRET_NAME}' created. Add your authorized key manually:"
    echo "    printf '%s' 'YOUR_KEY' | gcloud secrets versions add ${SECRET_NAME} --data-file=- --project=${PROJECT_ID}"
  else
    echo "==> Secret '${SECRET_NAME}' already exists."
  fi

  # Grant runtime SA read access only to this single secret
  gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="roles/secretmanager.secretAccessor" \
    --project="${PROJECT_ID}" \
    --quiet
fi

# 7. Optional budget alert (ONLY if permitted by hackathon organizers and BILLING_ACCOUNT_ID is set)
if [[ -n "${BILLING_ACCOUNT_ID}" ]]; then
  echo "==> Attempting to create \$${BUDGET_AMOUNT_USD} USD budget alert (50%, 90%, 100%)..."
  gcloud billing budgets create \
    --billing-account="${BILLING_ACCOUNT_ID}" \
    --display-name="JanSahay AI Monthly Target (\$${BUDGET_AMOUNT_USD})" \
    --budget-amount="${BUDGET_AMOUNT_USD}USD" \
    --filter-projects="projects/${PROJECT_ID}" \
    --threshold-rule=percent=0.5 \
    --threshold-rule=percent=0.9 \
    --threshold-rule=percent=1.0 \
    --quiet || echo "WARN: Budget alert creation skipped (check billing permissions or create in Console)."
else
  echo "==> BILLING_ACCOUNT_ID not set; skipping budget alert creation."
fi

echo "==> Phase 2 bootstrap complete."
echo "Next: add secret version (if gemini_api_key mode), verify region/model availability, and build/deploy in Phase 5."

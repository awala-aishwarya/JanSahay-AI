#!/usr/bin/env bash
# JanSahay AI — Google Cloud Run Deployment Script (Phase 5)
#
# Run inside Google Cloud Shell (where gcloud is pre-installed and authenticated).
# Before executing, validate leaf-level flags using `gcloud help`:
#   gcloud help builds submit
#   gcloud help run deploy
#   gcloud help run services describe
#
# Usage:
#   export PROJECT_ID="your-assigned-hackathon-project-id"
#   export REGION="asia-south1"
#   export SERVICE_NAME="jansahay-ai"
#   export ALLOW_UNAUTHENTICATED="true"   # set "false" if org restricts public access
#   bash infra/deploy.sh

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-}"
REGION="${REGION:-asia-south1}"
SERVICE_NAME="${SERVICE_NAME:-jansahay-ai}"
AR_REPO="${AR_REPO:-jansahay-repo}"
IMAGE_NAME="${IMAGE_NAME:-jansahay-ai}"
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo v1)}"
SA_NAME="${SA_NAME:-jansahay-run-sa}"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
SECRET_NAME="${SECRET_NAME:-jansahay-gemini-api-key}"
ALLOW_UNAUTHENTICATED="${ALLOW_UNAUTHENTICATED:-true}"

if [[ -z "${PROJECT_ID}" ]]; then
  echo "ERROR: Set PROJECT_ID to your assigned hackathon Google Cloud project ID."
  exit 1
fi

IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${IMAGE_NAME}:${IMAGE_TAG}"
echo "==> Building image via Cloud Build: ${IMAGE_URI}"

gcloud builds submit \
  --project="${PROJECT_ID}" \
  --config="cloudbuild.yaml" \
  --substitutions="_REGION=${REGION},_AR_REPO=${AR_REPO},_IMAGE_NAME=${IMAGE_NAME},_TAG=${IMAGE_TAG}" \
  --quiet \
  .

AUTH_FLAG="--allow-unauthenticated"
if [[ "${ALLOW_UNAUTHENTICATED}" != "true" ]]; then
  AUTH_FLAG="--no-allow-unauthenticated"
fi

echo "==> Deploying ${SERVICE_NAME} to Cloud Run in ${REGION} (${AUTH_FLAG})..."
gcloud run deploy "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --image="${IMAGE_URI}" \
  --service-account="${SA_EMAIL}" \
  --platform=managed \
  --port=8080 \
  --cpu=1 \
  --memory=512Mi \
  --min-instances=0 \
  --max-instances=2 \
  --timeout=120 \
  --set-env-vars="AI_AUTH_MODE=gemini_api_key,GEMINI_MODEL=gemini-4-neon,GEMINI_THINKING_LEVEL=low,MAX_OUTPUT_TOKENS=4096,MAX_UPLOAD_BYTES=10485760,RATE_LIMIT_PER_MINUTE=15" \
  --set-secrets="GEMINI_API_KEY=${SECRET_NAME}:latest" \
  "${AUTH_FLAG}" \
  --quiet

SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --format="value(status.url)" \
  --quiet)"

echo "==> Deployed URL: ${SERVICE_URL}"
echo "==> Quick health check:"
curl -fsS "${SERVICE_URL}/health" || true
echo ""

#!/usr/bin/env bash
# JanSahay AI — Optional Teardown Script (Phase 6)
#
# DO NOT EXECUTE unless you explicitly want to DELETE all deployed Cloud Run resources.
# Review every command carefully before running in Google Cloud Shell.
#
# Usage:
#   export PROJECT_ID="gemini-sprints26hyd-1317"
#   export REGION="asia-south1"
#   bash infra/teardown.sh

set -euo pipefail

PROJECT_ID="${PROJECT_ID:-gemini-sprints26hyd-1317}"
REGION="${REGION:-asia-south1}"
SERVICE_NAME="${SERVICE_NAME:-jansahay-ai}"
AR_REPO="${AR_REPO:-jansahay-repo}"
SECRET_NAME="${SECRET_NAME:-jansahay-gemini-api-key}"
SA_NAME="${SA_NAME:-jansahay-run-sa}"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

echo "WARNING: This will delete Cloud Run service, Artifact Registry repo, secret, and service account in ${PROJECT_ID}."
read -r -p "Type DELETE to confirm: " CONFIRM
if [[ "${CONFIRM}" != "DELETE" ]]; then
  echo "Aborted."
  exit 0
fi

gcloud run services delete "${SERVICE_NAME}" \
  --region="${REGION}" \
  --project="${PROJECT_ID}" \
  --quiet

gcloud artifacts repositories delete "${AR_REPO}" \
  --location="${REGION}" \
  --project="${PROJECT_ID}" \
  --quiet

gcloud secrets delete "${SECRET_NAME}" \
  --project="${PROJECT_ID}" \
  --quiet

gcloud iam service-accounts delete "${SA_EMAIL}" \
  --project="${PROJECT_ID}" \
  --quiet

echo "Teardown complete."

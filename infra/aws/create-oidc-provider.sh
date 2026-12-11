#!/usr/bin/env bash
set -euo pipefail

PROVIDER_URL="https://token.actions.githubusercontent.com"
PROVIDER_SUFFIX="oidc-provider/token.actions.githubusercontent.com"

command -v aws >/dev/null 2>&1 || {
  echo "AWS CLI is required. Run this from AWS CloudShell or a machine with AWS CLI configured." >&2
  exit 1
}

existing_arn="$(aws iam list-open-id-connect-providers \
  --query "OpenIDConnectProviderList[?contains(Arn, '${PROVIDER_SUFFIX}')].Arn | [0]" \
  --output text)"

if [[ -n "$existing_arn" && "$existing_arn" != "None" ]]; then
  echo "GitHub OIDC provider already exists: ${existing_arn}" >&2
  printf '%s\n' "$existing_arn"
  exit 0
fi

provider_arn="$(aws iam create-open-id-connect-provider \
  --url "$PROVIDER_URL" \
  --client-id-list sts.amazonaws.com \
  --query 'OpenIDConnectProviderArn' \
  --output text)"

echo "Created GitHub OIDC provider: ${provider_arn}" >&2
printf '%s\n' "$provider_arn"

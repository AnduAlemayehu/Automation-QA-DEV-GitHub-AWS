# Automation-QA: GitHub Actions + AWS Allure hosting (DEV)

This is an overlay for the existing Playwright + TypeScript project. Copy these files into the project root, replacing the existing `.github/workflows/playwright.yml`, `config/env.config.ts`, and `.gitignore`. The existing Azure YAML pipelines are intentionally not changed.

## What this deployment does

- Runs the existing Playwright `desktop` and `mobile` projects against DEV.
- Uses Node.js 20 and Chromium, matching the existing project and Azure pipeline.
- Generates Allure 2 HTML reports using the project's installed `allure-commandline`.
- Restores the previous report's `history/` directory before generating the next report.
- Publishes a unique report under `dev/runs/<run-number>-<run-id>/`.
- Publishes the current report under `dev/latest/`.
- Hosts the report through CloudFront HTTPS while keeping the S3 bucket private.
- Uses GitHub OIDC temporary credentials instead of static AWS access keys.
- Sends a Gmail message when Gmail secrets are configured.
- Runs daily at 06:17 UTC (09:17 Ethiopia time) and can also be started manually.

## Before you start: repository and security

1. Confirm you are authorized to use this company automation source, DEV endpoints, and test accounts from your personal AWS account.
2. Keep the GitHub repository private.
3. The uploaded source archive contained hardcoded test credentials in `config/env.config.ts`, `data/loginData.json`, and the unused `login` object in `data/betslipSettingsData.json`. This overlay removes those values and removes the unused `login` object. Rotate any real credentials that were present in the archive.
4. Review `data/`, test fixtures, storage-state files, screenshots, traces, and report attachments for secrets or personal/company data before publishing reports publicly.
5. A public CloudFront report URL is readable by anyone who has the URL. The S3 bucket remains private, but CloudFront intentionally serves the DEV report publicly. Do not publish reports containing sensitive information.

## 1. Merge this overlay into the project

Extract this ZIP into the root of `Automation-QA-dev`, preserving the folder structure. Allow the three replacement files to overwrite the existing files.

The overlay also replaces `data/loginData.json` with empty credential fields and removes the unused embedded `login` block from `data/betslipSettingsData.json`; the current betslip settings spec only reads the `modifySettings` and `revertSettings` sections.

The overlay does not modify:
- `azure-pipeline.yaml`
- `azure-pipeline-security-auth-login.yml`
- `pipeline.yaml` (if present)
- the existing test specs or page objects
- the existing Playwright configuration

The workflow runs only the existing Playwright projects named `desktop` and `mobile`. The uploaded `playwright.config.ts` currently defines those projects with `Desktop Chrome` and DEV base URLs. This is mobile-web testing against the mobile website, not native Android/iOS automation or full device emulation.

## 2. Create the AWS GitHub OIDC provider

Use AWS CloudShell or a terminal authenticated to the personal AWS account that will own the report bucket.

Set the AWS region for the stack:

```bash
aws configure
aws sts get-caller-identity
```

The account ID returned must be your personal AWS account.

Run:

```bash
bash infra/aws/create-oidc-provider.sh
```

Copy the final ARN printed by the script. The script reuses the provider if it already exists.

## 3. Deploy the AWS resources

Choose a globally unique bucket name, for example `my-automation-qa-dev-allure-<unique-suffix>`. Do not use the company's existing bucket unless you have explicit authorization.

Find your GitHub repository owner and repository name from its URL. For example, for `https://github.com/OWNER/REPOSITORY`, the owner is `OWNER` and repository is `REPOSITORY`.

Find the repository's **default branch** in GitHub Settings → Branches. The default branch is used by the scheduled workflow's OIDC identity. It may be `main` or `master`; do not automatically use `dev` here unless `dev` is actually the default branch.

Deploy the stack from the project root:

```bash
aws cloudformation deploy \
  --region eu-west-1 \
  --template-file infra/aws/allure-reporting.yml \
  --stack-name automation-qa-dev-allure \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
    BucketName=YOUR_GLOBALLY_UNIQUE_BUCKET_NAME \
    GitHubOwner=YOUR_GITHUB_OWNER \
    GitHubRepository=YOUR_REPOSITORY_NAME \
    GitHubWorkflowBranch=YOUR_GITHUB_DEFAULT_BRANCH \
    GitHubOidcProviderArn=YOUR_GITHUB_OIDC_PROVIDER_ARN
```

This creates:
- a private S3 bucket with public access blocked;
- a CloudFront distribution and Origin Access Control (OAC);
- a bucket policy that grants that distribution read-only access to the `dev/` report prefix;
- a GitHub OIDC IAM role with write access only to the bucket's `dev/` prefix and invalidation access only to this distribution.

CloudFront distribution deployment can take several minutes.

Get the stack outputs:

```bash
aws cloudformation describe-stacks \
  --region eu-west-1 \
  --stack-name automation-qa-dev-allure \
  --query "Stacks[0].Outputs" \
  --output table
```

Save the output values for the GitHub repository variables below.

## 4. Configure GitHub Actions variables

Open the GitHub repository → Settings → Secrets and variables → Actions → Variables.

Create these repository variables from the CloudFormation outputs:

| Variable | Value |
|---|---|
| `AWS_ROLE_ARN` | `GitHubActionsRoleArn` |
| `AWS_REGION` | `eu-west-1` |
| `AWS_REPORT_BUCKET` | `ReportBucketName` |
| `CLOUDFRONT_DISTRIBUTION_ID` | `CloudFrontDistributionId` |
| `CLOUDFRONT_DOMAIN` | `CloudFrontDomainName` |

Do not create `AWS_ACCESS_KEY_ID` or `AWS_SECRET_ACCESS_KEY`. The workflow authenticates with OIDC.

## 5. Configure DEV test credentials

Open Settings → Secrets and variables → Actions → Secrets.

Create:

| Secret | Purpose |
|---|---|
| `DEV_USERNAME` | DEV automation account username |
| `DEV_PASSWORD` | DEV automation account password |
| `DEV_NEWPASSWORD` | Optional new password used by password-change tests |

Use dedicated non-production test accounts. Never paste credentials into YAML or commit `.env`.

The replacement `config/env.config.ts` loads `.env` locally and reads pipeline secrets from environment variables. For local execution, copy `.env.example` to `.env` and fill in the DEV values.

## 6. Configure Gmail notification secrets

Create these additional GitHub Actions secrets:

| Secret | Value |
|---|---|
| `GMAIL_USERNAME` | Gmail sender address |
| `GMAIL_APP_PASSWORD` | Gmail app password |
| `GMAIL_TO` | Recipient email address(es), comma-separated |

The workflow uses Gmail SMTP over TLS on port 465. Google says App Passwords require 2-Step Verification and are not available for every account; OAuth 2.0 is preferred where practical. If your Workspace administrator blocks App Passwords, use an approved OAuth-based sender or Amazon SES instead. Never store your normal Gmail password in GitHub.

## 7. Commit the overlay

The workflow file must exist on the repository's **default branch** for scheduled runs. It checks out the DEV source branch (`dev`) for test execution.

```bash
git status
git add .github/workflows/playwright.yml config/env.config.ts .gitignore .env.example scripts infra README-GITHUB-AWS-DEV.md
git commit -m "Add DEV GitHub Actions Allure deployment to AWS"
git push origin YOUR_DEFAULT_BRANCH
```

If your DEV source branch is not named `dev`, change the workflow's checkout default and manual input default to the actual branch name. Keep `GitHubWorkflowBranch` set to the branch containing the workflow file (normally the default branch).

## 8. Run the first test manually

In GitHub:
1. Open Actions.
2. Select `DEV Playwright + Allure + AWS`.
3. Select **Run workflow**.
4. Keep `source_branch` set to `dev` (or your actual DEV source branch).
5. Run the workflow from the repository's default branch.

The workflow runs:

```bash
npm ci
npx playwright install --with-deps chromium
npx playwright test --project=desktop --project=mobile
npx allure-commandline generate allure-results --clean -o allure-report
```

Test failures do not prevent report generation or publication. The workflow is marked failed at the end if tests fail, but the Allure report and email are still produced when the corresponding services are available.

## 9. Report URLs

After the first successful publication:

- Latest: `https://CLOUDFRONT_DOMAIN/dev/latest/index.html`
- This run: `https://CLOUDFRONT_DOMAIN/dev/runs/RUN_NUMBER-RUN_ID/index.html`

The workflow invalidates `/dev/latest/*` after publishing. Build-specific reports are immutable paths and are not invalidated.

Allure 2 history is restored from the previous `dev/latest/history/` before each report generation, then the new report's history is published back to S3.

## 10. Schedule

The included cron is:

```yaml
- cron: "17 6 * * *"
```

It runs daily at 06:17 UTC (09:17 in Ethiopia). Edit the cron expression in `.github/workflows/playwright.yml` to change the time. GitHub scheduled workflows run from the repository's default branch and can occasionally start later than the requested minute.

## 11. Important project-specific notes

- `package.json` in the uploaded archive has no npm scripts; the workflow correctly invokes Playwright and Allure directly.
- The existing project pins Playwright 1.58.2 and Allure Commandline 2.37.0 in its package dependencies; the workflow uses `npm ci`.
- The existing CI Playwright configuration excludes the API and security projects. This workflow intentionally runs only `desktop` and `mobile`, as requested for the DEV desktop/mobile-web deployment.
- The existing `mobile` project uses Playwright's `Desktop Chrome` descriptor. It targets the mobile website but does not currently apply a phone viewport/touch device profile. Validate before changing this behavior.
- The Azure pipeline's company bucket and CloudFront distribution are not referenced by this workflow. Azure files are preserved.
- This CloudFormation stack is designed for the personal AWS account and creates a new report bucket/distribution. AWS charges may apply for CloudFront requests/data transfer, S3 storage/requests, and invalidations; review current pricing and Free Tier eligibility before running frequently.
- The workflow's public CloudFront URL is intentionally public. If reports must be restricted to company/team users, replace this with signed URLs or an authenticated access layer before publishing.

## 12. Troubleshooting

**AWS `Not authorized to perform sts:AssumeRoleWithWebIdentity`:**
- Confirm `AWS_ROLE_ARN` is the CloudFormation output.
- Confirm the IAM role trust policy's `GitHubWorkflowBranch` equals the branch from which the workflow file runs (normally the GitHub default branch).
- Confirm the GitHub owner and repository spelling exactly matches the actual repository.
- Confirm workflow permissions include `id-token: write`.

**S3 AccessDenied:**
- Confirm the stack is deployed and `AWS_REPORT_BUCKET` matches its output.
- Do not add broad S3 administrator permissions; the role is intentionally limited to `dev/`.

**No Allure history:**
- The first run has no history. Trends appear after subsequent successful runs.
- Ensure `dev/latest/history/` is present in S3 after the first report.

**Gmail authentication error:**
- Confirm 2-Step Verification and an App Password are supported for the sender account.
- Store the app password in `GMAIL_APP_PASSWORD`, not the normal account password.

# Official Playwright image
FROM mcr.microsoft.com/playwright:v1.57.0-jammy

WORKDIR /app

# Install AWS CLI (for uploading reports)
RUN apt-get update && apt-get install -y awscli

# Copy dependency files first (cache optimization)
COPY package*.json ./

# Install dependencies
RUN npm ci

# Install Allure CLI
RUN npm install -g allure-commandline

# Copy project
COPY . .

# Install Playwright browsers
RUN npx playwright install --with-deps

# Create required folders
RUN mkdir -p allure-results allure-report

# Default command
CMD sh -c "\
  npx playwright test || true && \
  allure generate allure-results --clean -o allure-report && \
  aws s3 sync allure-report s3://automation-qa-allure-reports/dev/$(date +%s)/ \
"
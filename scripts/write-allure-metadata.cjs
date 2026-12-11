const fs = require("node:fs");
const path = require("node:path");

const resultsDir = path.resolve("allure-results");
fs.mkdirSync(resultsDir, { recursive: true });

const env = process.env;
const runPrefix = `${env.GITHUB_RUN_NUMBER || "local"}-${env.GITHUB_RUN_ID || "local"}`;
const domain = (env.CLOUDFRONT_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
const buildReportUrl = domain
  ? `https://${domain}/dev/runs/${runPrefix}/index.html`
  : "";

const environmentLines = [
  "Environment=DEV",
  `Branch=${env.SOURCE_BRANCH || env.GITHUB_REF_NAME || "local"}`,
  `Commit=${env.GITHUB_SHA || "local"}`,
  `Build_ID=${env.GITHUB_RUN_ID || "local"}`,
  `Build_Number=${env.GITHUB_RUN_NUMBER || "local"}`,
  "Pipeline=GitHub Actions",
  "Browser=Chromium",
  "Platform=Desktop and Mobile Web",
];

fs.writeFileSync(
  path.join(resultsDir, "environment.properties"),
  `${environmentLines.join("\n")}\n`,
  "utf8"
);

const executor = {
  name: "GitHub Actions",
  type: "github",
  url: env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY
    ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`
    : "",
  buildOrder: Number(env.GITHUB_RUN_NUMBER || 0),
  buildName: `DEV automation #${env.GITHUB_RUN_NUMBER || "local"}`,
  buildUrl: env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY && env.GITHUB_RUN_ID
    ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`
    : "",
  reportUrl: buildReportUrl,
  reportName: `DEV Allure report #${env.GITHUB_RUN_NUMBER || "local"}`,
};

fs.writeFileSync(
  path.join(resultsDir, "executor.json"),
  `${JSON.stringify(executor, null, 2)}\n`,
  "utf8"
);

console.log("Wrote Allure environment.properties and executor.json.");

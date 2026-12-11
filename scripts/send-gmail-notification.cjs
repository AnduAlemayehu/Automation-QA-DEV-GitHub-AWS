const fs = require("node:fs");
const nodemailer = require("nodemailer");

function emptyCounts() {
  return { passed: 0, failed: 0, flaky: 0, skipped: 0, other: 0 };
}

function countReport(report) {
  const counts = emptyCounts();

  function addStatus(status) {
    switch (String(status || "").toLowerCase()) {
      case "expected":
      case "passed":
        counts.passed += 1;
        break;
      case "unexpected":
      case "failed":
      case "timedout":
      case "timed_out":
        counts.failed += 1;
        break;
      case "flaky":
        counts.flaky += 1;
        break;
      case "skipped":
        counts.skipped += 1;
        break;
      default:
        counts.other += 1;
        break;
    }
  }

  function visitSuite(suite) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        // The Playwright JSON reporter normally provides test.status.
        // Fall back to the final result status if necessary.
        const status = test.status || (test.results || []).at(-1)?.status;
        addStatus(status);
      }
    }
    for (const child of suite.suites || []) visitSuite(child);
  }

  for (const suite of report.suites || []) visitSuite(suite);
  return counts;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

async function main() {
  const {
    GMAIL_USERNAME,
    GMAIL_APP_PASSWORD,
    GMAIL_TO,
    TEST_EXIT_CODE = "1",
    REPORT_EXIT_CODE = "1",
    ALLURE_LATEST_URL = "",
    ALLURE_BUILD_URL = "",
    CLOUDFRONT_DOMAIN = "",
    GITHUB_SERVER_URL = "https://github.com",
    GITHUB_REPOSITORY = "",
    GITHUB_RUN_ID = "",
    GITHUB_RUN_NUMBER = "",
    GITHUB_REF_NAME = "dev",
    SOURCE_BRANCH = "dev",
  } = process.env;

  if (!GMAIL_USERNAME || !GMAIL_APP_PASSWORD || !GMAIL_TO) {
    console.log("Gmail configuration is incomplete; notification skipped.");
    return;
  }

  let counts = emptyCounts();
  const reportPath = "playwright-report.json";
  if (fs.existsSync(reportPath)) {
    try {
      counts = countReport(JSON.parse(fs.readFileSync(reportPath, "utf8")));
    } catch (error) {
      console.error(`Could not parse ${reportPath}: ${error.message}`);
    }
  }

  const total = counts.passed + counts.failed + counts.flaky + counts.skipped + counts.other;
  const passRate = total ? ((counts.passed / total) * 100).toFixed(2) : "0.00";
  const testStatus = TEST_EXIT_CODE === "0" ? "PASSED" : "FAILED";
  const reportStatus = REPORT_EXIT_CODE === "0" ? "Generated" : "Generation failed";
  const latestReportUrl = ALLURE_LATEST_URL || (CLOUDFRONT_DOMAIN ? `https://${CLOUDFRONT_DOMAIN.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/dev/latest/index.html` : "");
  const workflowUrl = GITHUB_REPOSITORY && GITHUB_RUN_ID
    ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
    : "";

  const subject = `[DEV Automation] ${testStatus} - Run #${GITHUB_RUN_NUMBER || GITHUB_RUN_ID || "local"}`;
  const text = [
    "DEV Playwright automation execution completed.",
    "",
    `Environment: DEV`,
    `Branch: ${SOURCE_BRANCH || GITHUB_REF_NAME}`,
    `Execution status: ${testStatus}`,
    `Allure report status: ${reportStatus}`,
    `Passed: ${counts.passed}`,
    `Failed: ${counts.failed}`,
    `Flaky: ${counts.flaky}`,
    `Skipped: ${counts.skipped}`,
    `Other: ${counts.other}`,
    `Total: ${total}`,
    `Pass rate: ${passRate}%`,
    `Latest Allure report: ${latestReportUrl || "Not published"}`,
    `This-run Allure report: ${ALLURE_BUILD_URL || "Not published"}`,
    `GitHub Actions run: ${workflowUrl || "Not available"}`,
  ].join("\n");

  const html = `
    <h2>DEV Playwright automation execution</h2>
    <p><b>Environment:</b> DEV<br>
    <b>Branch:</b> ${escapeHtml(SOURCE_BRANCH || GITHUB_REF_NAME)}<br>
    <b>Execution status:</b> ${escapeHtml(testStatus)}<br>
    <b>Allure report:</b> ${escapeHtml(reportStatus)}</p>
    <table border="1" cellpadding="6" cellspacing="0">
      <tr><th>Metric</th><th>Count</th></tr>
      <tr><td>Passed</td><td>${counts.passed}</td></tr>
      <tr><td>Failed</td><td>${counts.failed}</td></tr>
      <tr><td>Flaky</td><td>${counts.flaky}</td></tr>
      <tr><td>Skipped</td><td>${counts.skipped}</td></tr>
      <tr><td>Other</td><td>${counts.other}</td></tr>
      <tr><th>Total</th><th>${total}</th></tr>
    </table>
    <p><b>Pass rate:</b> ${passRate}%</p>
    <p><a href="${escapeHtml(latestReportUrl)}">Open latest Allure report</a></p>
    <p><a href="${escapeHtml(ALLURE_BUILD_URL)}">Open this run's report</a></p>
    <p><a href="${escapeHtml(workflowUrl)}">Open GitHub Actions run</a></p>
  `;

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: GMAIL_USERNAME,
      pass: GMAIL_APP_PASSWORD.replace(/\s/g, ""),
    },
  });

  await transporter.sendMail({
    from: `"Automation QA" <${GMAIL_USERNAME}>`,
    to: GMAIL_TO,
    subject,
    text,
    html,
  });

  console.log("Gmail notification sent.");
}

main().catch((error) => {
  console.error("Gmail notification failed:", error.message);
  process.exitCode = 1;
});

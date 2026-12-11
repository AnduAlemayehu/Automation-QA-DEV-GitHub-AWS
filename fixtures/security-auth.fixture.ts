
import { test as base, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

import { ENV } from '../config/env.config';
import { DesktopUIVersion } from '../pages/desktop/version/DesktopVersionDetector';
import { DesktopVersionDetector } from '../pages/desktop/version/DesktopVersionDetector';
import { createDesktopLoginPage } from '../pages/desktop/auth/DesktopLoginFactory';

type SecurityFinding = {
  type: string;
  severity: string;
  message?: string;
  url?: string;
  status?: number;
};

type WebSocketEvent = {
  type: string;
  severity: string;
  url: string;
  message?: string;
};

type SecurityFixtures = {
  securityDesktopPage: import('@playwright/test').Page;
  securityDesktopVersion: DesktopUIVersion;
};

function safeUrl(url: string): string {
  try {
    const parsed = new URL(url);

    // Remove sensitive URL information from security reports/logs.
    parsed.username = '';
    parsed.password = '';
    parsed.search = '';
    parsed.hash = '';

    return parsed.toString();
  } catch {
    return '[invalid-url]';
  }
}

function redactText(value: unknown): string {
  const text =
    value instanceof Error
      ? value.message
      : String(value);

  return text
    .replace(
      /password\s*[:=]\s*["']?[^"'&\s]+/gi,
      'password=[REDACTED]'
    )
    .replace(
      /token\s*[:=]\s*["']?[^"'&\s]+/gi,
      'token=[REDACTED]'
    )
    .replace(
      /authorization\s*[:=]\s*["']?[^"'&\s]+/gi,
      'authorization=[REDACTED]'
    );
}

export const test = base.extend<SecurityFixtures>({
  securityDesktopPage: async ({ page, context }, use, testInfo) => {
    const findings: SecurityFinding[] = [];
    const websocketEvents: WebSocketEvent[] = [];

    // ---------------------------------------------------------
    // Browser console errors/warnings
    // ---------------------------------------------------------

    page.on('console', message => {
      const messageType = message.type();

      if (
        messageType === 'error' ||
        messageType === 'warning'
      ) {
        const finding: SecurityFinding = {
          type: 'browser-console',
          severity: messageType,
          message: redactText(message.text()),
        };

        findings.push(finding);

        console.log(
          `[SECURITY-CONSOLE-${messageType.toUpperCase()}] ${finding.message}`
        );
      }
    });

    // ---------------------------------------------------------
    // JavaScript/page errors
    // ---------------------------------------------------------

    page.on('pageerror', error => {
      const finding: SecurityFinding = {
        type: 'javascript-error',
        severity: 'error',
        message: redactText(error),
      };

      findings.push(finding);

      console.log(
        `[SECURITY-JAVASCRIPT-ERROR] ${finding.message}`
      );
    });

    // ---------------------------------------------------------
    // Failed network requests
    // ---------------------------------------------------------

    page.on('requestfailed', request => {
      const finding: SecurityFinding = {
        type: 'request-failed',
        severity: 'error',
        url: safeUrl(request.url()),
        message: redactText(
          request.failure()?.errorText ||
            'Request failed'
        ),
      };

      findings.push(finding);

      console.log(
        `[SECURITY-REQUEST-FAILED] ${request.method()} ${safeUrl(request.url())}`
      );
    });

    // ---------------------------------------------------------
    // HTTP errors
    // ---------------------------------------------------------

    page.on('response', response => {
      const status = response.status();

      if (status >= 400) {
        const finding: SecurityFinding = {
          type: 'http-error',
          severity:
            status >= 500
              ? 'error'
              : 'warning',
          url: safeUrl(response.url()),
          status,
          message: `HTTP ${status}`,
        };

        findings.push(finding);

        console.log(
          `[SECURITY-HTTP-${status}] ${response.request().method()} ${safeUrl(response.url())}`
        );
      }
    });

    // ---------------------------------------------------------
    // WebSocket monitoring
    // ---------------------------------------------------------

    page.on('websocket', ws => {
      const wsUrl = safeUrl(ws.url());

      websocketEvents.push({
        type: 'websocket-open',
        severity: 'info',
        url: wsUrl,
      });

      console.log(
        `[SECURITY-WEBSOCKET-OPEN] ${wsUrl}`
      );

      ws.on('socketerror', error => {
        websocketEvents.push({
          type: 'websocket-error',
          severity: 'error',
          url: wsUrl,
          message: redactText(error),
        });

        console.log(
          `[SECURITY-WEBSOCKET-ERROR] ${wsUrl}`
        );
      });

      ws.on('close', () => {
        websocketEvents.push({
          type: 'websocket-close',
          severity: 'info',
          url: wsUrl,
        });

        console.log(
          `[SECURITY-WEBSOCKET-CLOSE] ${wsUrl}`
        );
      });
    });

    // ---------------------------------------------------------
    // Authentication
    // ---------------------------------------------------------

    if (
      !ENV.desktopBaseUrl ||
      !ENV.username ||
      !ENV.password
    ) {
      throw new Error(
        'Missing desktop URL, username, or password in ENV configuration'
      );
    }

    console.log(
      `Security test: navigating to ${safeUrl(ENV.desktopBaseUrl)}`
    );

    await page.goto(ENV.desktopBaseUrl, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForLoadState('networkidle');

    const version =
      await new DesktopVersionDetector(page).detect();

    const loginPage =
      createDesktopLoginPage(page, version);

    console.log(
      'Security test: starting fresh desktop login'
    );

    await loginPage.loginAndWait(
      ENV.username,
      ENV.password
    );

    console.log(
      'Security test: desktop login successful'
    );

    // ---------------------------------------------------------
    // Run the actual security test
    // ---------------------------------------------------------

    await use(page);

    // ---------------------------------------------------------
    // Create security report
    // ---------------------------------------------------------

    const reportDir =
      process.env.SECURITY_REPORT_DIR ||
      'security-results';

    fs.mkdirSync(reportDir, {
      recursive: true,
    });

    const reportDate =
      new Date()
        .toISOString()
        .slice(0, 10);

    const buildId =
      process.env.BUILD_BUILDID ||
      'local';

   
    const reportFile =
  path.join(
    reportDir,
    `security-desktop-${reportDate}-build${buildId}-worker${testInfo.workerIndex}.json`
  );
      

    const report = {
      target: safeUrl(ENV.desktopBaseUrl),
      generatedAt:
        new Date().toISOString(),
      buildId,
      authenticated: true,

      summary: {
        totalFindings:
          findings.length,

        browserConsoleIssues:
          findings.filter(
            finding =>
              finding.type ===
              'browser-console'
          ).length,

        javascriptErrors:
          findings.filter(
            finding =>
              finding.type ===
              'javascript-error'
          ).length,

        requestFailures:
          findings.filter(
            finding =>
              finding.type ===
              'request-failed'
          ).length,

        http4xx:
          findings.filter(
            finding =>
              finding.type ===
                'http-error' &&
              (finding.status ?? 0) >=
                400 &&
              (finding.status ?? 0) < 500
          ).length,

        http5xx:
          findings.filter(
            finding =>
              finding.type ===
                'http-error' &&
              (finding.status ?? 0) >=
                500
          ).length,

        websocketOpens:
          websocketEvents.filter(
            event =>
              event.type ===
              'websocket-open'
          ).length,

        websocketErrors:
          websocketEvents.filter(
            event =>
              event.type ===
              'websocket-error'
          ).length,

        websocketCloses:
          websocketEvents.filter(
            event =>
              event.type ===
              'websocket-close'
          ).length,
      },

      findings,
      websocketEvents,
    };

    fs.writeFileSync(
      reportFile,
      JSON.stringify(
        report,
        null,
        2
      ),
      'utf8'
    );

    console.log(
      `Security JSON report created: ${reportFile}`
    );

    await context.close();
  },

  securityDesktopVersion: async ({ securityDesktopPage }, use) => {
    const version =
      await new DesktopVersionDetector(securityDesktopPage).detect();

    await use(version);
  },
});

export { expect };

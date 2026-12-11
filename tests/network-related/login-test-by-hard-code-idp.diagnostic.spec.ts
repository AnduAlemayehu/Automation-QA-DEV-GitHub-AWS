import { test, expect, Page, APIRequestContext } from '@playwright/test';
import fs from 'node:fs/promises';

import { ENV } from '../../config/env.config';

// TEMPORARY CI DIAGNOSTIC ONLY.
// Remove these constants and use ENV credentials after the IDP issue is identified.
const TEST_USERNAME = 'B6553';
const TEST_PASSWORD = 'Abcd@1234';

type DiagnosticRecord = {
  time: string;
  type: string;
  [key: string]: unknown;
};

type DiagnosticEntry = {
  type: string;
  [key: string]: unknown;
};

function redact(value: string | null | undefined): string | null | undefined {
  if (!value) return value;

  return value
    .replace(
      /("?(?:password|passwd|token|access_token|refresh_token|authorization|cookie|session_id)"?\s*[:=]\s*")([^\"]*)/gi,
      '$1<REDACTED>',
    )
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer <REDACTED>');
}

function selectedEnvironment(): string {
  return process.env.TEST_ENV || 'idp';
}

function relevant(url: string): boolean {
  return /api|auth|login|token|session|oauth|demo_login|user_login|s3|asset/i.test(
    url,
  );
}

function shouldCaptureResponse(response: import('@playwright/test').Response): boolean {
  const type = response.request().resourceType();
  return (
    relevant(response.url()) ||
    type === 'document' ||
    type === 'script' ||
    type === 'stylesheet' ||
    response.status() >= 400
  );
}

async function capturePublicIp(request: APIRequestContext): Promise<string> {
  try {
    const response = await request.get('https://api.ipify.org?format=json', {
      timeout: 10_000,
    });
    const body = await response.json();
    return body.ip || '<IP unavailable>';
  } catch (error) {
    return `<IP unavailable: ${String(error)}>`;
  }
}

async function captureStorage(page: Page) {
  return page.evaluate(() => ({
    url: window.location.href,
    localStorageKeys: Object.keys(window.localStorage),
    sessionStorageKeys: Object.keys(window.sessionStorage),
    localStorageValues: Object.fromEntries(
      Object.entries(window.localStorage).map(([key, value]) => [
        key,
        /token|password|authorization|session/i.test(key)
          ? '<REDACTED>'
          : value.slice(0, 500),
      ]),
    ),
    sessionStorageValues: Object.fromEntries(
      Object.entries(window.sessionStorage).map(([key, value]) => [
        key,
        /token|password|authorization|session/i.test(key)
          ? '<REDACTED>'
          : value.slice(0, 500),
      ]),
    ),
  }));
}

function printDiagnosticSummary(
  records: DiagnosticRecord[],
  environment: string,
  publicIp: string,
  finalUrl: string,
) {
  const requests = records.filter((record) => record.type === 'request');
  const responses = records.filter((record) => record.type === 'response');
  const failures = records.filter((record) => record.type === 'request-failed');
  const browserErrors = records.filter(
    (record) =>
      record.type === 'javascript-error' ||
      (record.type === 'browser-console' &&
        ['error', 'warning'].includes(String(record.level))),
  );
  const navigations = records.filter((record) => record.type === 'navigation');

  console.log('\n============================================================');
  console.log(`DIAGNOSTIC SUMMARY | ENV=${environment}`);
  console.log('============================================================');
  console.log(`CI: ${process.env.CI ? 'true' : 'false'}`);
  console.log(`Public IP: ${publicIp}`);
  console.log(`Final URL: ${finalUrl}`);
  console.log(`Relevant requests: ${requests.length}`);
  console.log(`Relevant responses: ${responses.length}`);
  console.log(`Failed requests: ${failures.length}`);
  console.log(`Browser/page errors: ${browserErrors.length}`);

  console.log('\n-- NAVIGATION --');
  for (const item of navigations) {
    console.log(`[NAVIGATION] ${item.url}`);
  }

  console.log('\n-- API / ASSET RESPONSES --');
  for (const item of responses) {
    const status = Number(item.status);
    const marker = status >= 400 ? 'FAIL' : 'PASS';
    const body = item.body
      ? ` | body=${String(item.body).replace(/\s+/g, ' ').slice(0, 300)}`
      : '';

    console.log(
      `[${marker}] ${item.method} ${status} ${item.url}${body}`,
    );

    const headers = item.diagnosticHeaders as
      | Record<string, unknown>
      | undefined;

    if (headers) {
      const importantHeaders = Object.entries(headers).filter(
        ([, value]) => value !== undefined && value !== '',
      );

      if (importantHeaders.length > 0) {
        console.log(
          `       headers=${JSON.stringify(Object.fromEntries(importantHeaders))}`,
        );
      }
    }
  }

  console.log('\n-- FAILED REQUESTS --');
  if (failures.length === 0) {
    console.log('None');
  } else {
    for (const item of failures) {
      console.log(
        `[FAIL] ${item.method} ${item.url} | ${item.failure}`,
      );
    }
  }

  console.log('\n-- BROWSER / JAVASCRIPT ERRORS --');
  if (browserErrors.length === 0) {
    console.log('None');
  } else {
    for (const item of browserErrors) {
      console.log(
        `[${item.type}] ${item.message || item.text}`,
      );
    }
  }

  console.log('============================================================\n');
}

test.describe('[Diagnostics] Codegen login environment blockage', () => {
  test.use({ storageState: undefined });

  test('identify login bootstrap failure', async ({ page, request }, testInfo) => {
    test.setTimeout(180_000);

    const env = selectedEnvironment();
    const records: DiagnosticRecord[] = [];

    const record = (entry: DiagnosticEntry) => {
      records.push({
        time: new Date().toISOString(),
        ...entry,
      });
    };

    const screenshot = async (name: string) => {
      const file = testInfo.outputPath(`${env}-${name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      await testInfo.attach(`${env}-${name}`, {
        path: file,
        contentType: 'image/png',
      });
    };

    page.on('console', (message) => {
      record({
        type: 'browser-console',
        level: message.type(),
        text: redact(message.text()),
      });
    });

    page.on('pageerror', (error) => {
      record({
        type: 'javascript-error',
        message: error.message,
        stack: error.stack || '',
      });
    });

    page.on('requestfailed', (requestEvent) => {
      record({
        type: 'request-failed',
        method: requestEvent.method(),
        url: requestEvent.url(),
        failure: requestEvent.failure()?.errorText || 'unknown',
        postData: redact(requestEvent.postData()),
      });
    });

    page.on('request', (requestEvent) => {
      if (!relevant(requestEvent.url())) return;

      record({
        type: 'request',
        method: requestEvent.method(),
        url: requestEvent.url(),
        postData: redact(requestEvent.postData()),
      });
    });

    page.on('response', async (response) => {
      if (!shouldCaptureResponse(response)) return;

      const headers = await response.allHeaders();
      const contentType = headers['content-type'] || '';
      const resourceType = response.request().resourceType();
      let body: string | undefined;

      // Keep response bodies for APIs and small textual bootstrap resources.
      // Do not read JavaScript bundles into the diagnostic output.
      if (
        relevant(response.url()) ||
        /json|html/i.test(contentType)
      ) {
        try {
          body = redact(await response.text()) || undefined;
        } catch {
          body = '<response body unavailable>';
        }
      }

      record({
        type: 'response',
        method: response.request().method(),
        url: response.url(),
        status: response.status(),
        resourceType,
        contentType,
        body,
        diagnosticHeaders: {
          server: headers.server,
          via: headers.via,
          location: headers.location,
          'www-authenticate': headers['www-authenticate'],
          'access-control-allow-origin': headers['access-control-allow-origin'],
          'access-control-allow-credentials':
            headers['access-control-allow-credentials'],
          'access-control-allow-methods': headers['access-control-allow-methods'],
          'access-control-allow-headers': headers['access-control-allow-headers'],
          'x-request-id': headers['x-request-id'],
          'x-correlation-id': headers['x-correlation-id'],
          'x-cache': headers['x-cache'],
          'cf-ray': headers['cf-ray'],
        },
      });
    });

    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) {
        record({ type: 'navigation', url: frame.url() });
      }
    });

    const publicIp = await capturePublicIp(request);
    record({
      type: 'execution-context',
      environment: env,
      publicIp,
      ci: Boolean(process.env.CI),
      buildId: process.env.BUILD_BUILDID || process.env.BUILD_ID || '',
      agentName: process.env.AGENT_NAME || '',
      agentMachineName: process.env.AGENT_MACHINENAME || '',
      userAgent: await page.evaluate(() => navigator.userAgent).catch(() => ''),
    });

    console.log(`🌍 TEST_ENV: ${env}`);
    console.log(`🌐 Execution public IP: ${publicIp}`);
    console.log(`🖥 Login URL: ${ENV.desktopBaseUrl}`);
    console.log(`👤 Hardcoded test username configured: ${Boolean(TEST_USERNAME)}`);
    console.log(`🔑 Hardcoded test password configured: ${Boolean(TEST_PASSWORD)}`);

    expect(TEST_USERNAME, 'Test username is not configured').toBeTruthy();
    expect(TEST_PASSWORD, 'Test password is not configured').toBeTruthy();

    // Start at the login root. Opening /app directly can reuse an existing
    // session or bypass the login/bootstrap flow entirely.
    const loginUrl =
      env === 'idp'
        ? 'https://d.shivajiexchange.com/'
        : ENV.desktopBaseUrl;

    console.log(`🖥 Starting clean login navigation: ${loginUrl}`);
    await page.goto(loginUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {
      console.log('⚠️ Network did not become idle within 20 seconds; continuing diagnostics.');
    });
    await page.waitForTimeout(2_000);
    await screenshot('01-after-navigation');

    const ageButton = page.getByRole('button', { name: 'YES', exact: true });
    if (await ageButton.isVisible({ timeout: 15_000 }).catch(() => false)) {
      await ageButton.click();
      record({ type: 'age-verification', result: 'clicked' });
    } else {
      record({ type: 'age-verification', result: 'not-visible' });
    }

    const username = page.getByRole('textbox', { name: 'Username', exact: true });
    const usernameVisible = await username
      .isVisible({ timeout: 30_000 })
      .catch(() => false);

    record({
      type: 'login-form-check',
      usernameVisible,
      currentUrl: page.url(),
    });

    if (!usernameVisible) {
      await screenshot('02-login-form-missing');

      const storage = await captureStorage(page).catch((error) => ({
        error: String(error),
      }));

      const diagnostic = {
        environment: env,
        publicIp,
        currentUrl: page.url(),
        pageTitle: await page.title().catch(() => '<title unavailable>'),
        usernameVisible,
        storage,
        records,
      };

      const file = testInfo.outputPath(`${env}-login-blockage.json`);
      await fs.writeFile(file, JSON.stringify(diagnostic, null, 2), 'utf8');
      await testInfo.attach(`${env}-login-blockage`, {
        path: file,
        contentType: 'application/json',
      });

      printDiagnosticSummary(records, env, publicIp, page.url());

      throw new Error(
        `Login form was not rendered for ${env}. See Allure attachments for the exact API response, CORS/WAF headers, failed requests, public IP, and browser errors.`,
      );
    }

    await username.fill(TEST_USERNAME);
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill(TEST_PASSWORD);

    const showButton = page.getByRole('button', { name: 'Show', exact: true });
    if (await showButton.isVisible().catch(() => false)) {
      await showButton.click();
    }

    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await screenshot('03-after-submit');

    await expect(page).not.toHaveURL(/\/login/i, { timeout: 60_000 });
    await screenshot('04-authenticated');

    const storage = await captureStorage(page);
    record({ type: 'authenticated', url: page.url(), storage });

    const file = testInfo.outputPath(`${env}-login-diagnostic.json`);
    await fs.writeFile(
      file,
      JSON.stringify(
        { environment: env, publicIp, finalUrl: page.url(), records },
        null,
        2,
      ),
      'utf8',
    );
    await testInfo.attach(`${env}-login-diagnostic`, {
      path: file,
      contentType: 'application/json',
    });

    printDiagnosticSummary(records, env, publicIp, page.url());
  });
});

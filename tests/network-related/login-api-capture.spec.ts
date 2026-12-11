import { test } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ENV } from '../../config/env.config';
import { DesktopVersionDetector } from '../../pages/desktop/version/DesktopVersionDetector';
import { createDesktopLoginPage } from '../../pages/desktop/auth/DesktopLoginFactory';

type LoginNetworkRecord = {
  type: 'request' | 'response' | 'requestfailed';
  method?: string;
  url: string;
  status?: number;
  errorText?: string;
  headers?: Record<string, string>;
  postData?: string | null;
  responseBody?: string;
  timestamp: string;
};

function sanitizeHeaders(
  headers: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).filter(
      ([name]) =>
        ![
          'authorization',
          'cookie',
          'set-cookie',
          'proxy-authorization',
        ].includes(name.toLowerCase()),
    ),
  );
}

function sanitizeText(value: string | null): string | null {
  if (!value) return value;

  return value
    .replace(
      /("?(?:password|passwd|token|access_token|refresh_token|authorization|session_id)"?\s*[:=]\s*")([^\"]*)/gi,
      '$1<REDACTED>',
    )
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer <REDACTED>');
}

function isLoginRelated(url: string): boolean {
  return /login|auth|token|session|signin|sign-in|oauth/i.test(url);
}

test.describe('[Diagnostics] Capture login API', () => {
  test.use({ storageState: undefined });

  test('capture sanitized login request and response', async ({ page }) => {
    test.setTimeout(120000);

    if (!ENV.username || !ENV.password) {
      throw new Error('Missing username or password in ENV configuration');
    }

    const records: LoginNetworkRecord[] = [];

    page.on('request', (request) => {
      if (!isLoginRelated(request.url())) return;

      records.push({
        type: 'request',
        method: request.method(),
        url: request.url(),
        headers: sanitizeHeaders(request.headers()),
        postData: sanitizeText(request.postData()),
        timestamp: new Date().toISOString(),
      });
    });

    page.on('response', async (response) => {
      if (!isLoginRelated(response.url())) return;

      const record: LoginNetworkRecord = {
        type: 'response',
        method: response.request().method(),
        url: response.url(),
        status: response.status(),
        headers: sanitizeHeaders(await response.allHeaders()),
        timestamp: new Date().toISOString(),
      };

      const contentType =
        (await response.headerValue('content-type')) ?? '';

      if (
        contentType.includes('json') ||
        contentType.includes('text')
      ) {
        try {
          record.responseBody = sanitizeText(await response.text()) ?? undefined;
        } catch {
          // Body may be unavailable after navigation or an aborted request.
        }
      }

      records.push(record);
    });

    page.on('requestfailed', (request) => {
      if (!isLoginRelated(request.url())) return;

      records.push({
        type: 'requestfailed',
        method: request.method(),
        url: request.url(),
        errorText: request.failure()?.errorText,
        timestamp: new Date().toISOString(),
      });
    });

    await page.goto(ENV.desktopBaseUrl, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForLoadState('networkidle');

    const versionDetector = new DesktopVersionDetector(page);
    const version = await versionDetector.detect();
    const loginPage = createDesktopLoginPage(page, version);

    await loginPage.login(ENV.username, ENV.password);
    await loginPage.verifyLoginSuccess();

    const outputDirectory = path.resolve(
      'test-results',
      'network-capture',
    );
    await fs.mkdir(outputDirectory, { recursive: true });

    const outputPath = path.join(
      outputDirectory,
      'login-api-sanitized.json',
    );

    await fs.writeFile(
      outputPath,
      JSON.stringify(
        {
          capturedAt: new Date().toISOString(),
          environment: process.env.TEST_ENV ?? 'dev',
          version,
          records,
        },
        null,
        2,
      ),
      'utf8',
    );

    console.log(`✅ Sanitized login capture written to ${outputPath}`);
    console.log(`📊 Login-related records: ${records.length}`);
  });
});

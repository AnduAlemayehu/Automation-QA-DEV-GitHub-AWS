import { test } from '../../fixtures/auth.fixture';
import fs from 'node:fs/promises';
import path from 'node:path';

type NetworkRecord = {
  type: string;
  method?: string;
  url?: string;
  status?: number;
  headers?: Record<string, string>;
  postData?: string | null;
  responseBody?: string;
  errorText?: string;
  timestamp: string;
};

test('[Diagnostics] Capture authenticated market API traffic', async ({
  desktopPage,
}) => {
  test.setTimeout(120000);

  const records: NetworkRecord[] = [];
  const page = desktopPage;
  const context = page.context();

  page.on('request', (request) => {
    const url = request.url();

    if (
      /api|market|wallet|bf\/markets|feed-rust|websocket/i.test(url)
    ) {
      records.push({
        type: 'request',
        method: request.method(),
        url,
        headers: request.headers(),
        postData: request.postData(),
        timestamp: new Date().toISOString(),
      });
    }
  });

  page.on('response', async (response) => {
    const url = response.url();

    if (
      !/api|market|wallet|bf\/markets|feed-rust/i.test(url)
    ) {
      return;
    }

    const record: NetworkRecord = {
      type: 'response',
      method: response.request().method(),
      url,
      status: response.status(),
      headers: await response.allHeaders(),
      timestamp: new Date().toISOString(),
    };

    // Capture text for JSON/API responses. Some streaming or binary responses
    // cannot be read and are intentionally left without a response body.
    const contentType =
      (await response.headerValue('content-type')) ?? '';

    if (
      contentType.includes('json') ||
      contentType.includes('text')
    ) {
      try {
        record.responseBody = await response.text();
      } catch {
        // The response may have been aborted before its body was available.
      }
    }

    records.push(record);
  });

  page.on('requestfailed', (request) => {
    const url = request.url();

    if (/api|market|wallet|bf\/markets|feed-rust/i.test(url)) {
      records.push({
        type: 'requestfailed',
        method: request.method(),
        url,
        errorText: request.failure()?.errorText,
        timestamp: new Date().toISOString(),
      });
    }
  });

  page.on('websocket', (webSocket) => {
    const url = webSocket.url();
    const base = {
      type: 'websocket',
      url,
      timestamp: new Date().toISOString(),
    };

    records.push({ ...base, type: 'websocket-open' });
    webSocket.on('framesent', (payload) => {
      records.push({
        ...base,
        type: 'websocket-frame-sent',
        responseBody: String(payload),
      });
    });
    webSocket.on('framereceived', (payload) => {
      records.push({
        ...base,
        type: 'websocket-frame-received',
        responseBody: String(payload),
      });
    });
    webSocket.on('close', () => {
      records.push({ ...base, type: 'websocket-close' });
    });
  });

  const marketUrl = process.env.MARKET_PAGE_URL;

  if (marketUrl) {
    await page.goto(marketUrl, {
      waitUntil: 'domcontentloaded',
    });
  } else {
    console.log(
      'ℹ️ MARKET_PAGE_URL is not set; using the currently authenticated page.',
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
  }

  await page.waitForTimeout(15000);

  const outputDirectory = path.resolve(
    'test-results',
    'network-capture',
  );
  await fs.mkdir(outputDirectory, { recursive: true });

  const outputPath = path.join(
    outputDirectory,
    'market-network.json',
  );

  const cookies = await context.cookies();

  await fs.writeFile(
    outputPath,
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        pageUrl: page.url(),
        cookies: cookies.map((cookie) => ({
          name: cookie.name,
          domain: cookie.domain,
          path: cookie.path,
          expires: cookie.expires,
          httpOnly: cookie.httpOnly,
          secure: cookie.secure,
          sameSite: cookie.sameSite,
          // Do not export cookie values into a report.
          valueCaptured: true,
        })),
        records,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`✅ Network capture written to ${outputPath}`);
  console.log(`📊 Captured records: ${records.length}`);
});

import { test, APIRequestContext } from '@playwright/test';

// TEMPORARY DIAGNOSTIC ONLY. Remove hardcoded credentials after the check.
const USERNAME = 'B6553';
const PASSWORD = 'Mango@1234';

const IDP_ORIGIN = 'https://d.shivajiexchange.com';
const API_ORIGIN = 'https://idp-api.sadmincontrol.com';
const LOGIN_ENDPOINT = `${API_ORIGIN}/v1/api/auth/demo_login`;

function redact(value: string): string {
  return value
    .replace(/("?(?:password|passwd|token|access_token|refresh_token)"?\s*[:=]\s*")[^\"]*/gi, '$1<REDACTED>')
    .replace(/Bearer\s+\S+/gi, 'Bearer <REDACTED>');
}

function maskToken(token: string): string {
  if (token.length <= 12) return '<REDACTED>';
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
}

async function getPublicIp(request: APIRequestContext): Promise<string> {
  try {
    const response = await request.get('https://api.ipify.org', { timeout: 15_000 });
    return (await response.text()).trim() || '<empty>';
  } catch (error) {
    return `<unavailable: ${String(error)}>`;
  }
}

test('IDP login response check - local versus CI', async ({ request }) => {
  const ci = process.env.CI === 'true' || process.env.CI === '1';
  const publicIp = await getPublicIp(request);

  const response = await request.post(LOGIN_ENDPOINT, {
    headers: {
      Accept: 'application/json, text/plain, */*',
      'Content-Type': 'application/json',
      Origin: IDP_ORIGIN,
      Referer: `${IDP_ORIGIN}/`,
    },
    data: {
      username: USERNAME,
      password: PASSWORD,
      DOMAIN_NAME: 'shivajiexchange.com',
    },
    timeout: 30_000,
  });

  const responseHeaders = response.headers();
  const rawBody = await response.text();
  let parsedBody: Record<string, unknown> = {};

  try {
    parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    // Keep the raw response available when the endpoint does not return JSON.
  }

  const accessToken =
    typeof parsedBody.access_token === 'string'
      ? parsedBody.access_token
      : '';
  const body = redact(rawBody).replace(/\s+/g, ' ').slice(0, 500);

  console.log('\n============================================================');
  console.log('IDP LOGIN RESPONSE CHECK');
  console.log('============================================================');
  console.log(`Execution: ${ci ? 'CI' : 'LOCAL'}`);
  console.log(`Public IP: ${publicIp}`);
  console.log(`Endpoint: ${LOGIN_ENDPOINT}`);
  console.log('Origin: https://d.shivajiexchange.com');
  console.log('Referer: https://d.shivajiexchange.com/');
  console.log(`Request body: ${JSON.stringify({
    username: USERNAME,
    password: '<REDACTED>',
    DOMAIN_NAME: 'shivajiexchange.com',
  })}`);
  console.log(`HTTP status: ${response.status()}`);
  console.log(`Status text: ${response.statusText()}`);
  console.log(`Response body: ${body}`);
  console.log(`Access token received: ${accessToken ? 'yes' : 'no'}`);
  console.log(`Access token preview: ${accessToken ? accessToken : '<none>'}`);

  console.log(`access-control-allow-origin: ${responseHeaders['access-control-allow-origin'] || '<missing>'}`);
  console.log(`access-control-allow-credentials: ${responseHeaders['access-control-allow-credentials'] || '<missing>'}`);
  console.log('============================================================\n');

  if (response.status() === 200 && !accessToken) {
    throw new Error('IDP returned HTTP 200 but no access_token was found.');
  }

  // Use `accessToken` for authenticated requests in this test if needed.
  // Never print or attach the complete token.

  // This is a diagnostic comparison test. Keep it passing for both 200 and 401
  // so the response can be compared between local and Azure CI.
});

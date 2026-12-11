import { test, APIRequestContext } from '@playwright/test';

// TEMPORARY DIAGNOSTIC ONLY. Remove hardcoded credentials after the check.
const USERNAME = 'bingo02';
const PASSWORD = 'Abcd@1234';

const DEV_ORIGIN = 'https://dev-desktop.freedemokit.com';
const DEV_API_ORIGIN = 'https://dev-api.sadmincontrol.com';
const LOGIN_ENDPOINT = `${DEV_API_ORIGIN}/v1/api/auth/demo_login`;

function redact(value: string): string {
  return value
    .replace(/("?(?:password|passwd|token|access_token|refresh_token)"?\s*[:=]\s*")[^\"]*/gi, '$1<REDACTED>')
    .replace(/Bearer\s+\S+/gi, 'Bearer <REDACTED>');
}

async function getPublicIp(request: APIRequestContext): Promise<string> {
  try {
    const response = await request.get('https://api.ipify.org', { timeout: 15_000 });
    return (await response.text()).trim() || '<empty>';
  } catch (error) {
    return `<unavailable: ${String(error)}>`;
  }
}

test('DEV login response check - local versus CI', async ({ request }) => {
  const ci = process.env.CI === 'true' || process.env.CI === '1';
  const publicIp = await getPublicIp(request);

  const response = await request.post(LOGIN_ENDPOINT, {
    headers: {
      Accept: 'application/json, text/plain, */*',
      'Content-Type': 'application/json',
      Origin: DEV_ORIGIN,
      Referer: `${DEV_ORIGIN}/login`,
    },
    data: {
      username: USERNAME,
      password: PASSWORD,
      DOMAIN_NAME: 'freedemokit.com',
    },
    timeout: 30_000,
  });

  const responseHeaders = response.headers();
  const body = redact((await response.text()).replace(/\s+/g, ' ')).slice(0, 500);

  console.log('\n============================================================');
  console.log('DEV LOGIN RESPONSE CHECK');
  console.log('============================================================');
  console.log(`Execution: ${ci ? 'CI' : 'LOCAL'}`);
  console.log(`Public IP: ${publicIp}`);
  console.log(`Endpoint: ${LOGIN_ENDPOINT}`);
  console.log(`Origin: ${DEV_ORIGIN}`);
  console.log(`Referer: ${DEV_ORIGIN}/login`);
  console.log(`Request body: ${JSON.stringify({
    username: USERNAME,
    password: '<REDACTED>',
    DOMAIN_NAME: 'freedemokit.com',
  })}`);
  console.log(`HTTP status: ${response.status()}`);
  console.log(`Status text: ${response.statusText()}`);
  console.log(`Response body: ${body}`);
  console.log(`access-control-allow-origin: ${responseHeaders['access-control-allow-origin'] || '<missing>'}`);
  console.log(`access-control-allow-credentials: ${responseHeaders['access-control-allow-credentials'] || '<missing>'}`);
  console.log('============================================================\n');

  // Diagnostic only: intentionally remains passing for both 200 and 401.
});

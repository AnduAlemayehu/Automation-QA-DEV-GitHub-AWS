import { APIRequestContext, APIResponse, expect } from '@playwright/test';

export type ApiConfig = {
  apiBaseUrl: string;
  marketBaseUrl: string;
  username?: string;
  password?: string;
};

export type LoginResult = {
  response: APIResponse;
  body: unknown;
  token?: string;
};

export function getApiConfig(): ApiConfig {
  const environment = process.env.TEST_ENV || 'dev';
  const prefix = environment.toUpperCase();

  const username =
    process.env.API_USERNAME ||
    process.env[`${prefix}_USERNAME`] ||
    process.env.USERNAME;

  const password =
    process.env.API_PASSWORD ||
    process.env[`${prefix}_PASSWORD`] ||
    process.env.PASSWORD;

  const apiEnvironment =
    process.env.API_ENVIRONMENT || environment;

  return {
    apiBaseUrl:
      process.env.API_BASE_URL ??
      `https://${apiEnvironment}-api.sadmincontrol.com`,
    marketBaseUrl:
      process.env.MARKET_BASE_URL ??
      `https://${apiEnvironment}-market.sadmincontrol.com`,
    username,
    password,
  };
}

export function getLoginUrl(config = getApiConfig()): string {
  const environment = process.env.TEST_ENV || 'dev';
  const prefix = environment.toUpperCase();

  return (
    process.env.LOGIN_API_URL ||
    process.env[`${prefix}_LOGIN_API_URL`] ||
    `${config.apiBaseUrl}/v1/api/auth/user_login_v2`
  );
}

export function parseJsonEnv(name: string, fallback: unknown = {}): unknown {
  const value = process.env[name];
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${name} must contain valid JSON`);
  }
}

function findToken(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;

  for (const [key, child] of Object.entries(value)) {
    if (
      /access[_-]?token|token|authorization|session[_-]?id/i.test(key) &&
      typeof child === 'string' &&
      child.length > 10
    ) {
      return child.replace(/^Bearer\s+/i, '');
    }

    const nested = findToken(child);
    if (nested) return nested;
  }

  return undefined;
}

export class FreemodeApiClient {
  readonly config: ApiConfig;
  token?: string;
  sessionId?: string;

  constructor(
    private readonly request: APIRequestContext,
    config = getApiConfig(),
  ) {
    this.config = config;
  }

  private authHeaders(): Record<string, string> {
    return this.token
      ? { authorization: `Bearer ${this.token}` }
      : {};
  }

  async login(): Promise<LoginResult> {
    const url = getLoginUrl(this.config);

    const domainName =
      process.env.API_DOMAIN_NAME ||
      new URL(this.config.apiBaseUrl).hostname
        .replace(/^(?:dev|sit|prod)-api\./i, '') ||
      'freedemokit.com';

    const payload = parseJsonEnv('LOGIN_PAYLOAD_JSON', {
      USERNAME: this.config.username,
      PASSWORD: this.config.password,
      DOMAIN_NAME: domainName,
    });

    const response = await this.request.post(url, {
      data: payload,
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
      },
    });

    const body = await response.json().catch(() => undefined);
    const token = findToken(body);

    this.token = token;
    this.sessionId = findString(body, [
      'session_id',
      'sessionId',
      'user_id',
      'userId',
    ]);

    return { response, body, token };
  }

  async wallet(sessionId = this.sessionId): Promise<APIResponse> {
    const query = sessionId
      ? `?session_id=${encodeURIComponent(sessionId)}`
      : '';

    return this.request.get(
      `${this.config.apiBaseUrl}/v1/user/wallets${query}`,
      { headers: this.authHeaders() },
    );
  }

  async refreshExposure(walletId: string): Promise<APIResponse> {
    return this.request.get(
      `${this.config.apiBaseUrl}/v1/api/refresh_exposure/${encodeURIComponent(walletId)}`,
      { headers: this.authHeaders() },
    );
  }

  async eventTypeMarkets(
    eventType = '4',
    maxResults = 75,
  ): Promise<APIResponse> {
    return this.request.get(
      `${this.config.marketBaseUrl}/bf/event-type-markets/${eventType}?maxResults=${maxResults}&locale=en`,
      { headers: this.authHeaders() },
    );
  }

  async markets(marketIds: string[]): Promise<APIResponse> {
    return this.request.post(
      `${this.config.marketBaseUrl}/bf/markets`,
      {
        data: { marketIds },
        headers: {
          ...this.authHeaders(),
          accept: 'application/json',
          'content-type': 'application/json',
        },
      },
    );
  }

  async marketStatus(
    marketIds: string[],
    statuses = ['2', '3'],
  ): Promise<APIResponse> {
    return this.request.post(
      `${this.config.marketBaseUrl}/market/status`,
      {
        data: {
          market_ids: marketIds.join(','),
          statuses: statuses.join(','),
          return_snapshot: 'Y',
        },
        headers: {
          ...this.authHeaders(),
          accept: 'application/json',
          'content-type': 'application/json',
        },
      },
    );
  }

  async currentUserOrder(): Promise<APIResponse> {
    return this.request.get(
      `${this.config.marketBaseUrl}/bf/current-user-order?locale=en`,
      { headers: this.authHeaders() },
    );
  }
}

export function findString(
  value: unknown,
  keys: string[],
): string | undefined {
  if (!value || typeof value !== 'object') return undefined;

  for (const [key, child] of Object.entries(value)) {
    if (keys.includes(key) && typeof child === 'string') return child;
    const nested = findString(child, keys);
    if (nested) return nested;
  }

  return undefined;
}

export async function expectJsonResponse(
  response: APIResponse,
  allowedStatuses: number[] = [200, 201],
): Promise<unknown> {
  expect(
    allowedStatuses,
    `Unexpected status ${response.status()} for ${response.url()}`,
  ).toContain(response.status());

  const contentType = response.headers()['content-type'] ?? '';
  expect(contentType).toMatch(/json/i);
  return response.json();
}

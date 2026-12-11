import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

import { ENV } from "../../config/env.config";
import { DesktopVersionDetector } from "../../pages/desktop/version/DesktopVersionDetector";
import { createDesktopLoginPage } from "../../pages/desktop/auth/DesktopLoginFactory";

type DiagnosticRecord = {
  timestamp: string;
  type: string;
  [key: string]: unknown;
};

type DiagnosticEntry = {
  type: string;
  [key: string]: unknown;
};

type AuthContext = {
  usernameConfigured: boolean;
  passwordConfigured: boolean;
  sessionCookieNames: string[];
  tokenStorageKeys: string[];
};

function getEnvironmentName(): string {
  return process.env.TEST_ENV || "dev";
}

function isApiRequest(url: string): boolean {
  return /\/api(?:\/|$)|\/auth(?:\/|$)|\/login(?:\/|$)|\/oauth(?:\/|$)|\/token(?:\/|$)|\/session(?:\/|$)|signin/i.test(
    url,
  );
}

function isHtml(contentType: string): boolean {
  return /text\/html|application\/xhtml/i.test(contentType);
}

function isJsonLike(contentType: string): boolean {
  return /json|text\/plain|javascript/i.test(contentType);
}

function truncate(
  value: string,
  maxLength = 700,
): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}... [truncated]`;
}

function redact(
  value: string | null | undefined,
): string | null | undefined {
  if (!value) {
    return value;
  }

  return value
    .replace(
      /("(?:password|passwd|token|access_token|refresh_token|authorization|session_id|sessionId|jwt|userToken|refreshToken|client_secret|secret)"\s*:\s*")([^"]*)(")/gi,
      "$1<REDACTED>$3",
    )
    .replace(
      /((?:password|passwd|token|access_token|refresh_token|authorization|session_id|sessionId|jwt|userToken|refreshToken|client_secret|secret)\s*[:=]\s*["']?)([^"',}\s]+)(["']?)/gi,
      "$1<REDACTED>$3",
    )
    .replace(
      /Bearer\s+[A-Za-z0-9._-]+/gi,
      "Bearer <REDACTED>",
    )
    .replace(
      /([?&](?:token|session_id|sessionId|access_token|refresh_token)=)[^&]+/gi,
      "$1<REDACTED>",
    );
}

function safeHeaders(
  headers: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).filter(
      ([name]) =>
        ![
          "authorization",
          "cookie",
          "set-cookie",
          "proxy-authorization",
          "x-api-key",
        ].includes(name.toLowerCase()),
    ),
  );
}

function getPath(url: string): string {
  try {
    const parsed = new URL(url);

    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

function getStatusLabel(status: number): string {
  if (status >= 200 && status < 300) {
    return "PASS";
  }

  if (status >= 300 && status < 400) {
    return "REDIRECT";
  }

  if (status >= 400 && status < 500) {
    return "FAIL - CLIENT ERROR";
  }

  if (status >= 500) {
    return "FAIL - SERVER ERROR";
  }

  return "UNKNOWN";
}

function getStatusIcon(status: number): string {
  if (status >= 200 && status < 300) {
    return "✅";
  }

  if (status >= 300 && status < 400) {
    return "↪️";
  }

  return "❌";
}

function safeAttachmentName(value: string): string {
  return value
    .replace(/https?:\/\//gi, "")
    .replace(/[^a-zA-Z0-9_.-]+/g, "_")
    .slice(0, 120);
}

function getConsoleMessageText(
  messageText: string,
): string {
  const redacted = redact(messageText) || "";
  const trimmed = redacted.trim();

  if (!trimmed) {
    return "";
  }

  // Prevent Angular/webpack/source-map dumps in the terminal.
  if (
    trimmed.length > 1_500 ||
    trimmed.includes("sourceMappingURL") ||
    trimmed.includes("ɵɵdefineComponent") ||
    trimmed.includes("CdkDropList") ||
    trimmed.includes("FavouritesManagerComponent") ||
    trimmed.includes("webpack")
  ) {
    return "<large frontend source dump omitted>";
  }

  return truncate(trimmed, 700);
}

function getReadableResponseBody(
  body: string,
  contentType: string,
): string {
  if (!body) {
    return "<empty response>";
  }

  if (isHtml(contentType)) {
    return "<HTML response omitted>";
  }

  const redactedBody = redact(body) || "";

  if (!isJsonLike(contentType)) {
    return `<${contentType || "unknown content type"} response omitted>`;
  }

  try {
    const parsed: unknown = JSON.parse(redactedBody);

    if (Array.isArray(parsed)) {
      return [
        `Array response: ${parsed.length} item(s)`,
        truncate(JSON.stringify(parsed, null, 2), 1_000),
      ].join("\n");
    }

    if (
      parsed !== null &&
      typeof parsed === "object"
    ) {
      const object = parsed as Record<string, unknown>;
      const keys = Object.keys(object);

      const importantFields = [
        "success",
        "status",
        "message",
        "error",
        "code",
        "authenticated",
        "isAuthenticated",
        "loggedIn",
        "user",
        "username",
        "data",
        "result",
      ];

      const importantValues = Object.fromEntries(
        importantFields
          .filter((field) => field in object)
          .map((field) => [field, object[field]]),
      );

      return [
        `JSON object with keys: ${keys
          .slice(0, 20)
          .join(", ")}`,
        Object.keys(importantValues).length > 0
          ? `Important fields:\n${JSON.stringify(
              importantValues,
              null,
              2,
            )}`
          : `Response preview:\n${truncate(
              JSON.stringify(object, null, 2),
              1_000,
            )}`,
      ].join("\n");
    }

    return String(parsed);
  } catch {
    return truncate(redactedBody, 700);
  }
}

function getReadableRequestBody(
  body: string | null,
): string {
  if (!body) {
    return "<empty request body>";
  }

  const redactedBody = redact(body) || "";

  try {
    return truncate(
      JSON.stringify(JSON.parse(redactedBody), null, 2),
      1_000,
    );
  } catch {
    return truncate(redactedBody, 700);
  }
}

test.describe("[Desktop] User Account Login Diagnostic", () => {
  // Always start the test without a saved authenticated session.
  test.use({
    storageState: undefined,
  });

  test(
    "@user Desktop: user login with valid credentials",
    async ({ page }, testInfo) => {
      test.setTimeout(180_000);

      const environment = getEnvironmentName();

      const records: DiagnosticRecord[] = [];
      const consoleMessages: string[] = [];
      const apiResponseTasks: Promise<void>[] = [];

      const record = (entry: DiagnosticEntry) => {
        records.push({
          timestamp: new Date().toISOString(),
          ...entry,
        });
      };

      const attachText = async (
        name: string,
        content: string,
      ) => {
        await testInfo.attach(name, {
          body: content || "<empty>",
          contentType: "text/plain",
        });
      };

      const saveScreenshot = async (name: string) => {
        const screenshotPath = testInfo.outputPath(
          `${environment}-${name}.png`,
        );

        await page.screenshot({
          path: screenshotPath,
          fullPage: true,
        });

        await testInfo.attach(`${environment}-${name}`, {
          path: screenshotPath,
          contentType: "image/png",
        });

        console.log(`[SCREENSHOT] ${name}`);
      };

      const getAuthContext =
        async (): Promise<AuthContext> => {
          const cookies = await page.context().cookies();

          const sessionCookieNames = cookies
            .filter((cookie) =>
              /session|token|auth|sid/i.test(
                cookie.name,
              ),
            )
            .map((cookie) => cookie.name);

          const tokenStorageKeys: string[] = [];

          try {
            const storageEntries =
              await page.evaluate(() => {
                const entries: Array<
                  [string, string]
                > = [];

                for (
                  let index = 0;
                  index < localStorage.length;
                  index += 1
                ) {
                  const key = localStorage.key(index);

                  if (key) {
                    entries.push([
                      key,
                      localStorage.getItem(key) || "",
                    ]);
                  }
                }

                return entries;
              });

            for (const [key] of storageEntries) {
              if (/token|auth|session|jwt/i.test(key)) {
                tokenStorageKeys.push(key);
              }
            }
          } catch {
            // Storage might be inaccessible on the current page.
          }

          return {
            usernameConfigured: Boolean(ENV.username),
            passwordConfigured: Boolean(ENV.password),
            sessionCookieNames,
            tokenStorageKeys,
          };
        };

      console.log("");
      console.log("================================");
      console.log("🖥 DESKTOP USER LOGIN DIAGNOSTIC");
      console.log("================================");
      console.log("");

      console.log(`🌍 TEST_ENV: ${environment}`);
      console.log(`🖥 Desktop URL: ${ENV.desktopBaseUrl}`);
      console.log(
        `👤 Username configured: ${Boolean(ENV.username)}`,
      );
      console.log(
        `🔑 Password configured: ${Boolean(ENV.password)}`,
      );

      await test.step(
        "Validate environment configuration",
        async () => {
          await test.step(
            "Username configured",
            async () => {
              expect(
                ENV.username,
                "Missing username in ENV configuration",
              ).toBeTruthy();
            },
          );

          await test.step(
            "Password configured",
            async () => {
              expect(
                ENV.password,
                "Missing password in ENV configuration",
              ).toBeTruthy();
            },
          );
        },
      );

      /*
       * Browser console listener.
       *
       * It ignores large Angular/webpack source dumps and prints only
       * useful browser messages.
       */
      page.on("console", (message) => {
        const text = getConsoleMessageText(
          message.text(),
        );

        if (
          !text ||
          text === "<large frontend source dump omitted>"
        ) {
          return;
        }

        const level = message.type().toUpperCase();

        const formattedMessage =
          `[BROWSER ${level}] ${text}`;

        if (message.type() === "error") {
          console.error(formattedMessage);
        } else if (message.type() === "warning") {
          console.warn(formattedMessage);
        } else {
          console.log(formattedMessage);
        }

        consoleMessages.push(
          `[${new Date().toISOString()}] ${formattedMessage}`,
        );

        record({
          type: "console",
          level: message.type(),
          text,
        });
      });

      /*
       * Frontend JavaScript errors.
       */
      page.on("pageerror", (error) => {
        const message = getConsoleMessageText(
          error.message,
        );

        const stack = getConsoleMessageText(
          error.stack || "",
        );

        console.error(`[PAGE ERROR] ${message}`);

        record({
          type: "pageerror",
          message,
          stack,
        });
      });

      /*
       * Failed network resources.
       */
      page.on("requestfailed", (request) => {
        const errorText =
          request.failure()?.errorText || "unknown";

        console.error("");
        console.error(
          `❌ REQUEST FAILED | ${request.method()} ${getPath(
            request.url(),
          )}`,
        );
        console.error(`   Reason: ${errorText}`);
        console.error("");

        record({
          type: "requestfailed",
          method: request.method(),
          url: request.url(),
          path: getPath(request.url()),
          error: errorText,
        });
      });

      /*
       * Outgoing API/fetch/XHR requests.
       */
      page.on("request", (request) => {
        const url = request.url();

        const isFetchOrXhr =
          request.resourceType() === "xhr" ||
          request.resourceType() === "fetch";

        if (!isApiRequest(url) && !isFetchOrXhr) {
          return;
        }

        const method = request.method();
        const requestPath = getPath(url);
        const requestBody = getReadableRequestBody(
          request.postData(),
        );

        console.log("");
        console.log(
          `➡️  API REQUEST | ${method} ${requestPath}`,
        );

        if (request.postData()) {
          console.log(`   Body: ${requestBody}`);
        }

        console.log("");

        record({
          type: "request",
          method,
          url,
          path: requestPath,
          resourceType: request.resourceType(),
          headers: safeHeaders(request.headers()),
          postData: redact(request.postData()),
        });
      });

      /*
       * API responses.
       *
       * Only API/XHR/fetch responses and HTTP failures are processed.
       * HTML, JavaScript bundles, CSS, and images are not printed.
       */
      page.on("response", (response) => {
        const responseTask = (async () => {
          const url = response.url();
          const status = response.status();
          const request = response.request();

          const isFetchOrXhr =
            request.resourceType() === "xhr" ||
            request.resourceType() === "fetch";

          const shouldCapture =
            isApiRequest(url) ||
            isFetchOrXhr ||
            status >= 400;

          if (!shouldCapture) {
            return;
          }

          const method = request.method();
          const responsePath = getPath(url);
          const statusLabel = getStatusLabel(status);
          const statusIcon = getStatusIcon(status);

          const contentType =
            (await response.headerValue(
              "content-type",
            )) || "";

          let rawResponseBody = "";

          if (
            isJsonLike(contentType) &&
            !isHtml(contentType)
          ) {
            try {
              rawResponseBody = await response.text();
            } catch {
              rawResponseBody = "<body unavailable>";
            }
          }

          const responseSummary =
            getReadableResponseBody(
              rawResponseBody,
              contentType,
            );

          console.log("");
          console.log(
            `${statusIcon} API RESPONSE | ${status} ${statusLabel}`,
          );
          console.log(`   Method:  ${method}`);
          console.log(`   URL:     ${responsePath}`);
          console.log(
            `   Type:    ${contentType || "unknown"}`,
          );

          if (
            responseSummary === "<HTML response omitted>"
          ) {
            console.log(
              "   Details: HTML response omitted",
            );
          } else {
            console.log(
              `   Details:\n${responseSummary}`,
            );
          }

          console.log("");

          record({
            type: "response",
            method,
            url,
            path: responsePath,
            status,
            statusLabel,
            contentType,
            responseSummary,
            headers: safeHeaders(
              await response.allHeaders(),
            ),
          });

          const attachmentContent = [
            `${statusIcon} ${status} ${statusLabel}`,
            "",
            `Method: ${method}`,
            `URL: ${url}`,
            `Path: ${responsePath}`,
            `Content-Type: ${
              contentType || "unknown"
            }`,
            "",
            "Readable response summary:",
            responseSummary,
          ].join("\n");

          const attachmentName = safeAttachmentName(
            `${method}-${status}-${responsePath}`,
          );

          await testInfo.attach(
            `API ${statusLabel} - ${attachmentName}`,
            {
              body: attachmentContent,
              contentType: "text/plain",
            },
          );
        })();

        apiResponseTasks.push(responseTask);
      });

      /*
       * Main-frame navigation logging.
       */
      page.on("framenavigated", (frame) => {
        if (frame !== page.mainFrame()) {
          return;
        }

        const url = frame.url();

        console.log(`[NAVIGATION] ${url}`);

        record({
          type: "navigation",
          url,
        });
      });

      await test.step("Open login page", async () => {
        await page.goto(ENV.desktopBaseUrl, {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        });

        await page.waitForLoadState("networkidle");

        await saveScreenshot("01-login-page");
      });

      const versionDetector =
        new DesktopVersionDetector(page);

      const version = await versionDetector.detect();

      console.log(
        `🖥 Login test running against ${version.toUpperCase()} UI`,
      );

      record({
        type: "version",
        version,
      });

      await attachText(
        "Detected UI version",
        [
          `Environment: ${environment}`,
          `Detected UI version: ${version.toUpperCase()}`,
          `Current URL: ${page.url()}`,
        ].join("\n"),
      );

      const loginPage = createDesktopLoginPage(
        page,
        version,
      );

      const startTime = Date.now();

      await test.step(
        `Login using ${version.toUpperCase()} UI`,
        async () => {
          await loginPage.login(
            ENV.username!,
            ENV.password!,
          );
        },
      );

      const endTime = Date.now();

      console.log(
        `🔗 URL after login submit: ${page.url()}`,
      );

      await saveScreenshot("02-after-login-submit");

      await test.step("Verify login success", async () => {
        await loginPage.verifyLoginSuccess();
      });

      await test.step(
        "Report authentication context",
        async () => {
          const authContext =
            await getAuthContext();

          console.log("");
          console.log("🔐 AUTHENTICATION CONTEXT");
          console.log(
            `   Username: ${
              authContext.usernameConfigured
                ? "configured"
                : "missing"
            }`,
          );
          console.log(
            `   Password: ${
              authContext.passwordConfigured
                ? "configured"
                : "missing"
            }`,
          );
          console.log(
            `   Session cookies: ${
              authContext.sessionCookieNames
                .join(", ") || "none detected"
            }`,
          );
          console.log(
            `   Token storage keys: ${
              authContext.tokenStorageKeys
                .join(", ") || "none detected"
            }`,
          );
          console.log("");

          await attachText(
            "Authentication context",
            [
              "AUTHENTICATION CONTEXT",
              "=======================",
              `Username: ${
                authContext.usernameConfigured
                  ? "configured"
                  : "missing"
              }`,
              `Password: ${
                authContext.passwordConfigured
                  ? "configured"
                  : "missing"
              }`,
              `Session cookies: ${
                authContext.sessionCookieNames
                  .join(", ") || "none detected"
              }`,
              `Token storage keys: ${
                authContext.tokenStorageKeys
                  .join(", ") || "none detected"
              }`,
              "",
              "Secret values are intentionally not printed.",
            ].join("\n"),
          );
        },
      );

      await test.step(
        "Wait for post-login network activity",
        async () => {
          await page.waitForTimeout(5_000);
        },
      );

      console.log(`🔗 Final URL: ${page.url()}`);

      await saveScreenshot("03-authenticated-page");

      /*
       * Wait for API listeners to finish reading response bodies
       * and creating Allure attachments.
       */
      await Promise.allSettled(apiResponseTasks);

      const apiRecords = records.filter(
        (record) => record.type === "response",
      );

      const passedApiResponses = apiRecords.filter(
        (record) => {
          const status = Number(record.status);

          return status >= 200 && status < 300;
        },
      );

      const failedApiResponses = apiRecords.filter(
        (record) => {
          const status = Number(record.status);

          return status >= 400;
        },
      );

      const apiSummary = [
        "API EXECUTION SUMMARY",
        "=====================",
        `Total API responses: ${apiRecords.length}`,
        `Passed responses: ${passedApiResponses.length}`,
        `Failed responses: ${failedApiResponses.length}`,
        "",
        "Passed endpoints:",
        ...(passedApiResponses.length > 0
          ? passedApiResponses.map(
              (record) =>
                `✅ ${record.status} ${record.method} ${record.path}`,
            )
          : ["None"]),
        "",
        "Failed endpoints:",
        ...(failedApiResponses.length > 0
          ? failedApiResponses.map(
              (record) =>
                `❌ ${record.status} ${record.method} ${record.path}`,
            )
          : ["None"]),
      ].join("\n");

      console.log("");
      console.log(apiSummary);
      console.log("");

      await attachText(
        "API execution summary",
        apiSummary,
      );

      await attachText(
        `${environment}-browser-console`,
        consoleMessages.join("\n") ||
          "No browser console messages captured",
      );

      const outputDirectory = path.resolve(
        testInfo.outputDir,
        "diagnostics",
      );

      await fs.mkdir(outputDirectory, {
        recursive: true,
      });

      const browserEventsPath = path.join(
        outputDirectory,
        `${environment}-browser-events.json`,
      );

      await fs.writeFile(
        browserEventsPath,
        JSON.stringify(
          {
            environment,
            desktopUrl: ENV.desktopBaseUrl,
            version,
            finalUrl: page.url(),
            records,
          },
          null,
          2,
        ),
        "utf8",
      );

      await testInfo.attach(
        `${environment}-browser-events`,
        {
          path: browserEventsPath,
          contentType: "application/json",
        },
      );

      await test.step(
        "Login should leave the login page",
        async () => {
          expect(
            page.url(),
            "Login should leave the login page",
          ).not.toContain("/login");
        },
      );

      const loginDurationSeconds = (
        (endTime - startTime) /
        1000
      ).toFixed(2);

      await test.step(
        "Attach diagnostic summary",
        async () => {
          await attachText(
            `${environment}-test-summary`,
            [
              "TEST SUMMARY",
              "============",
              `Environment: ${environment}`,
              `Desktop URL: ${ENV.desktopBaseUrl}`,
              `Detected UI version: ${version.toUpperCase()}`,
              `Final URL: ${page.url()}`,
              `Browser events: ${records.length}`,
              `Console messages: ${consoleMessages.length}`,
              `API responses: ${apiRecords.length}`,
              `Passed API responses: ${passedApiResponses.length}`,
              `Failed API responses: ${failedApiResponses.length}`,
              `Login duration: ${loginDurationSeconds} seconds`,
            ].join("\n"),
          );
        },
      );

      console.log(
        `⏱ Login completed in ${loginDurationSeconds} seconds`,
      );

      console.log("");
      console.log("================================");
      console.log(
        `✅ ${version.toUpperCase()} ${environment.toUpperCase()} LOGIN DIAGNOSTIC COMPLETED`,
      );
      console.log("================================");
      console.log("");
    },
  );
});

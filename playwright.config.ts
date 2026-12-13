import { defineConfig, devices } from "@playwright/test";

// import dotenv from "dotenv";

// // Load API/UI environment variables before any config or test imports use them.
// dotenv.config({
//   path: process.env.API_ENV_FILE || ".env.api",
// });

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./tests",

  timeout: 120_000,

  retries: isCI ? 1 : 0,

  fullyParallel: false,

  workers: isCI ? 1 : 1,

  reporter: [
    [
      "html",
      {
        open: "never",
      },
    ],

    ["list"],

    [
      "allure-playwright",
      {
        resultsDir: "allure-results",
      },
    ],

    [
      "json",
      {
        outputFile: "playwright-report.json",
      },
    ],
  ],

  expect: {
    timeout: 10_000,
  },

  use: {
    headless: true,

    launchOptions: {
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    },

    actionTimeout: 30_000,

    navigationTimeout: 30_000,

    trace: isCI ? "retain-on-failure" : "on-first-retry",
    screenshot: "only-on-failure",

    video: isCI ? "retain-on-failure" : "on-first-retry",
  },

  forbidOnly: isCI,

  projects: [
    ...(!isCI
      ? [
          {
            name: "security-desktop",

            testDir: "./tests/security/desktop",

            use: {
              ...devices["Desktop Chrome"],

              baseURL: "https://dev-desktop.freedemokit.com",
            },
          },
        
    {
      name: "mobile",

      testDir: "./tests/mobile",

      use: {
        ...devices["Desktop Chrome"],

        baseURL: "https://dev-mobile.freedemokit.com",
      },
    },
    {
      name: "desktop",

      testDir: "./tests/desktop",

      use: {
        ...devices["Desktop Chrome"],

        baseURL: "https://dev-desktop.freedemokit.com",
      },
    },

         
        ]
      : []),

     {
            name: "api-test",

            testDir: "./tests/api-test",

            use: {
              ...devices["Desktop Chrome"],

              baseURL: "https://dev-desktop.freedemokit.com",
            },
          },

  ],
});

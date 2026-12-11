
import { test } from "@playwright/test";

import { ENV } from "../../config/env.config";

import { DesktopVersionDetector } from "../../pages/desktop/version/DesktopVersionDetector";

import { createDesktopLoginPage } from "../../pages/desktop/auth/DesktopLoginFactory";

test.describe("[Desktop] User Account Login", () => {
  // Login test MUST start without authentication
  test.use({
    storageState: undefined,
  });

  test(
    "@user Desktop: user login with valid credentials",
    async ({ page }) => {
      console.log("\n================================");
      console.log("🖥 DESKTOP USER LOGIN TEST");
      console.log("================================\n");


      if (!ENV.username || !ENV.password) {
        throw new Error(
          "❌ Missing username or password in ENV configuration",
        );
      }

      await page.goto(ENV.desktopBaseUrl, {
        waitUntil: "domcontentloaded",
      });

      await page.waitForLoadState("networkidle");

      // ----------------------------------------
      // Detect deployed UI version
      // ----------------------------------------

      const versionDetector =
        new DesktopVersionDetector(page);

      const version =
        await versionDetector.detect();

      console.log(
        `🖥 Login test running against ${version.toUpperCase()}`,
      );

      // ----------------------------------------
      // Version-aware Login POM
      // ----------------------------------------

      const loginPage =
        createDesktopLoginPage(
          page,
          version,
        );

      const startTime = Date.now();

      await test.step(
        `Login using ${version.toUpperCase()} UI`,
        async () => {
          await loginPage.login(
            ENV.username,
            ENV.password,
          );
        },
      );

      const endTime = Date.now();

      await test.step(
        "Verify login success",
        async () => {
          await loginPage.verifyLoginSuccess();
        },
      );

      console.log(
        `⏱ Login completed in ${(
          (endTime - startTime) /
          1000
        ).toFixed(2)} seconds`,
      );

      console.log("\n================================");
      console.log(
        `✅ ${version.toUpperCase()} DESKTOP LOGIN TEST COMPLETED`,
      );
      console.log("================================\n");
    },
  );
});

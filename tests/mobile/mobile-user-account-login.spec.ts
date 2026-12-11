import { test } from "@playwright/test";

import { ENV } from "../../config/env.config";

import { MobileVersionDetector } from "../../pages/mobile/version/MobileVersionDetector";

import { createMobileLoginPage } from "../../pages/mobile/MobileLoginPage";

test.describe("Mobile - User Account Login", () => {
  // Login test MUST start without authentication
  test.use({
    storageState: undefined,
  });

  test("@user Mobile: user login with valid credentials", async ({ page }) => {
    console.log("\n================================");

    console.log("📱 MOBILE USER LOGIN TEST");

    console.log("================================\n");

    // ----------------------------------------
    // Validate credentials
    // ----------------------------------------

    if (!ENV.username || !ENV.password) {
      throw new Error("❌ Missing username or password in ENV configuration");
    }

    // ----------------------------------------
    // Navigate
    // ----------------------------------------

    await page.goto(ENV.mobileBaseUrl, {
      waitUntil: "domcontentloaded",
    });

    await page.waitForLoadState("networkidle");

    // ----------------------------------------
    // Detect deployed UI version
    // ----------------------------------------

    const versionDetector = new MobileVersionDetector(page);

    const version = await versionDetector.detect();

    console.log(`📱 Login test running against ${version.toUpperCase()}`);

    // ----------------------------------------
    // Create version-specific Login POM
    // ----------------------------------------

    const loginPage = createMobileLoginPage(page, version);

    // ----------------------------------------
    // Start login timer
    // ----------------------------------------

    const startTime = Date.now();

    // ----------------------------------------
    // Login
    // ----------------------------------------

    await test.step(`Login using ${version.toUpperCase()} UI`, async () => {
      await loginPage.login(ENV.username, ENV.password);
    });

    // ----------------------------------------
    // Login completed
    // ----------------------------------------

    const endTime = Date.now();

    // ----------------------------------------
    // Verify login
    // ----------------------------------------

    await test.step("Verify login success", async () => {
      await loginPage.verifyLoginSuccess();
    });

    // ----------------------------------------
    // Verify home page
    // ----------------------------------------

    // await test.step(
    //   'Verify mobile home page',
    //   async () => {

    //     await loginPage.verifyPageLoad();

    //   },
    // );

    // ----------------------------------------
    // Performance
    // ----------------------------------------

    console.log(
      `⏱ Login completed in ${((endTime - startTime) / 1000).toFixed(
        2,
      )} seconds`,
    );

    console.log("\n================================");

    console.log(`✅ ${version.toUpperCase()} LOGIN TEST COMPLETED`);

    console.log("================================\n");
  });
});

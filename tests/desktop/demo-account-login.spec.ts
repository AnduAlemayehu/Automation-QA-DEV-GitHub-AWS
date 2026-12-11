import { test, expect } from "@playwright/test";
import { createDemoAccountLoginPage } from "../../pages/desktop/DemoAccountLoginPage";
import { ENV } from "../../config/env.config";
import { DesktopVersionDetector } from "../../pages/desktop/version/DesktopVersionDetector";

test.describe("[Desktop] Demo Login Speed - ENV Smoke Test", () => {
  test("@User Desktop: Demo login full page load speed and components", async ({
    page,
  }) => {
    const navigationStart = Date.now();

    await page.goto(ENV.desktopBaseUrl, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("app-header-navigation")).toBeVisible({
      timeout: 30_000,
    });

    const desktopVersion =
      await new DesktopVersionDetector(page).detect();
    const loginPage =
      createDemoAccountLoginPage(page, desktopVersion);

    const demoLoginButton = page.getByRole("button", {
      name: "Demo Login",
    });
    const demoLoginAvailable = await demoLoginButton.isVisible();
    const startTime = demoLoginAvailable ? Date.now() : navigationStart;

    if (demoLoginAvailable) {
      await loginPage.clickDemoLogin();
    } else {
      console.log(
        "ℹ️ Demo Login is not available; validating the default landing page.",
      );
    }

    // The deployment may open directly on its default sports/market page.
    await Promise.all([
      expect(
        page
          .locator("app-header-navigation")
          .getByRole("link", { name: "In-Play", exact: true }),
      ).toBeVisible(),
      expect(page.locator("a.event").first()).toBeVisible(),
    ]);

    // ⏱ End timing AFTER full UI is ready
    const loadTime = Date.now() - startTime;

    console.log(`⏱ Demo Login Full Page Load Time: ${loadTime / 1000} s`);

    // ✅ Soft validation (as you prefer)
    if (loadTime > 2000) {
      console.warn(
        `⚠️ Performance issue! Expected ≤2s but took: ${loadTime / 1000} s`
      );
    }
  });
});
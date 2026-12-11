import { test, expect } from "../../fixtures/auth.fixture";

test.describe("[Desktop] Post-Login Landing Page Load - ENV Smoke Test", () => {
  test("@User Desktop: Default page sections load after login", async ({
    desktopPage,
  }) => {
    const startTime = Date.now();
    await Promise.all([
      expect(desktopPage.locator("app-header-navigation")).toBeVisible({
        timeout: 30_000,
      }),
      expect(
        desktopPage.locator("mat-drawer.sports-wrapper.mat-drawer-opened"),
      ).toBeVisible({
        timeout: 30_000,
      }),
      expect(desktopPage.locator("mat-drawer-content")).toBeVisible({
        timeout: 30_000,
      }),
      expect(desktopPage.locator("a.event").first()).toBeVisible({
        timeout: 30_000,
      }),
    ]);

    const loadTime = Date.now() - startTime;

    console.log(
      `⏱ Post-login header, sidebar and main content ready in ${loadTime / 1000} s`,
    );

    const footer = desktopPage.locator("app-footer");
    if (await footer.isVisible()) {
      const footerContent = (await footer.textContent())?.trim();
      if (footerContent) {
        console.log("✅ Footer content is rendered");
      } else {
        console.log("ℹ️ Footer is visible but has no content; skipping it");
      }
    } else {
      console.log("ℹ️ Footer is not rendered on this deployment; skipping it");
    }

    if (loadTime > 1500) {
      console.warn(
        `⚠️ Post-login page readiness exceeded 1.5s: ${loadTime / 1000} s`,
      );
    }
  });
});

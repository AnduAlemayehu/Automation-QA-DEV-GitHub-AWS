import { test, expect } from "../../fixtures/auth.fixture";

import { createEventDisplayLimitPage } from "../../pages/desktop/EventDisplayLimitPage";

test.describe("[Desktop][DEV] Event Display Limit Validation", () => {
  test(" Event Display Limit Per Page Validation", async ({
    desktopPage, desktopVersion }) => {
    const page = createEventDisplayLimitPage(desktopPage, desktopVersion);

    console.log("\n🚀 START EVENT DISPLAY LIMIT VALIDATION\n");

    // ============================================
    // BACKEND LIMIT
    // ============================================

    const backendLimit = 75;

    console.log(`✔ CONFIGURED LIMIT: ${backendLimit}`);

    // ============================================
    // DEFAULT PAGE VALIDATION
    // ============================================

    console.log("\n📄 VALIDATING DEFAULT PAGE EVENTS\n");

    await page.waitForPageReady();

    await page.autoScroll();

    const defaultEvents = await page.getDefaultEventCount();

    console.log("\n====================");
    console.log(`DEFAULT EVENTS: ${defaultEvents}`);
    console.log(`EXPECTED LIMIT: ${backendLimit}`);
    console.log("====================\n");

    expect(defaultEvents).toBeLessThanOrEqual(backendLimit);

    console.log("✔ Default page event limit validated");

    // ============================================
    // IN-PLAY PAGE VALIDATION
    // ============================================

    console.log("\n🎮 VALIDATING IN-PLAY EVENTS\n");

    await page.openInPlayPage();

    await page.autoScroll();

    const inPlayEvents = await page.getInPlayEventCount();

    console.log("\n====================");
    console.log(`IN-PLAY EVENTS: ${inPlayEvents}`);
    console.log(`EXPECTED LIMIT: ${backendLimit}`);
    console.log("====================\n");

    expect(inPlayEvents).toBeLessThanOrEqual(backendLimit);

    console.log("✔ In-Play event limit validated");

    console.log("\n🎉 EVENT DISPLAY LIMIT VALIDATION PASSED\n");
  });
});

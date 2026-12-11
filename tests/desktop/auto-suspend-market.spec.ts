// ============================================
// FILE:
// tests/desktop/auto-suspend-market.spec.ts
// ============================================

import { test } from "../../fixtures/auth.fixture";

import { createAutoSuspendMarketPage } from "../../pages/desktop/AutoSuspendMarketPage";

test.describe("[Desktop][DEV] Auto Suspend and Hide Market Validation", () => {
  test("[QA][FreeDemoKit][Desktop][DEV] Auto Suspend and Hide Market Validation", async ({
    desktopPage, desktopVersion }) => {
    test.setTimeout(300000);

    const page = createAutoSuspendMarketPage(desktopPage, desktopVersion);

    // ============================================
    // START
    // ============================================

    console.log("\n🚀 START AUTO SUSPEND VALIDATION\n");

    // ============================================
    // COMPLETE FLOW
    // ============================================

    await page.validateAutoSuspendFlow();
  });
});

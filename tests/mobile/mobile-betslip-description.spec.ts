import { test, expect } from "../../fixtures/auth.fixture";

import { MobileVersionDetector } from "../../pages/mobile/version/MobileVersionDetector";

import { createMobileEarlyBetPage } from "../../pages/mobile/MobileEarlyBetPage";

import betStakeData from "../../data/betStakeData.json";

test.describe("Mobile - Early Bet Placement + Description Validation Test", () => {
  test("User places bet and verifies description in My Bets", async ({
    mobilePage,
  }) => {
    console.log("\n================================");

    console.log("🎯 EARLY BET PLACEMENT TEST");

    console.log("================================\n");

    // ==========================================
    // 1. DETECT UI VERSION
    // ==========================================

    const versionDetector = new MobileVersionDetector(mobilePage);

    const version = await versionDetector.detect();

    console.log(`📱 Running Early Bet test against ${version.toUpperCase()}`);

    // ==========================================
    // 2. CREATE VERSION-AWARE POM
    // ==========================================

    const earlyBetPage = createMobileEarlyBetPage(mobilePage, version);

    // ==========================================
    // 3. GET ODD
    // ==========================================

    let selectedOdd: string;

    await test.step("Capture selected odd", async () => {
      selectedOdd = await earlyBetPage.getOddValue();

      console.log(`🎯 Selected Odd: ${selectedOdd}`);
    });

    // ==========================================
    // 4. CLICK ODD
    // ==========================================

    await test.step("Select betting odd", async () => {
      await earlyBetPage.clickOdd();
    });

    // ==========================================
    // 5. PLACE BET
    // ==========================================

    const stake = String(betStakeData[0]?.stake ?? "50");

    await test.step(`Place bet with stake ${stake}`, async () => {
      await earlyBetPage.placeBet(stake);

      await earlyBetPage.waitForSuccess();
    });

    // ==========================================
    // 6. OPEN MY BETS
    // ==========================================

    await test.step("Open My Bets", async () => {
      await earlyBetPage.openMyBets();

      await earlyBetPage.verifyBetRowVisible();
    });

    // ==========================================
    // 7. READ LATEST BET
    // ==========================================

    const betData = await earlyBetPage.getLatestBetData();

    console.log("🎯 Latest Bet:", betData);

    // ==========================================
    // 8. VALIDATE BET ID
    // ==========================================

    await test.step("Validate Bet ID", async () => {
      expect(betData.betId).toMatch(/^\d+$/);
    });

    // ==========================================
    // 9. VALIDATE DESCRIPTION
    // ==========================================

    await test.step("Validate bet description", async () => {
      expect(betData.description).toMatch(/\S/);
    });

    // ==========================================
    // 10. VALIDATE ODDS
    // ==========================================

    await test.step("Validate odds", async () => {
      expect(Number(betData.odds)).toBeGreaterThan(1);
    });

    // ==========================================
    // 11. VALIDATE STAKE
    // ==========================================

    await test.step("Validate stake", async () => {
      expect(Number(betData.stake)).toBeGreaterThan(0);
    });

    // ==========================================
    // 12. VALIDATE STATUS
    // ==========================================

    await test.step("Validate status", async () => {
      expect(betData.status).toBe("MATCHED");
    });

    console.log("\n================================");

    console.log(`✅ ${version.toUpperCase()} EARLY BET TEST COMPLETED`);

    console.log("================================\n");
  });
});

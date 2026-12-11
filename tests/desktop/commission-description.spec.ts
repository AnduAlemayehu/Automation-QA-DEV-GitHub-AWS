import { test, expect } from "../../fixtures/auth.fixture";
import { createAccountStatementCommissionPage } from "../../pages/desktop/AccountStatementCommissionPage";


test.describe("[Desktop][Account Statement] Commission Description Validation", () => {
  test(" Validate commission description formatting", async ({
    desktopPage, desktopVersion }) => {
    const page = createAccountStatementCommissionPage(desktopPage, desktopVersion);

    console.log("\n🚀 START COMMISSION DESCRIPTION VALIDATION\n");

    // ============================================
    // STEP 1
    // ============================================

    await page.openAccountStatement();

    // ============================================
    // STEP 2
    // ============================================

    await page.applyLast15DaysFilter();

    // ============================================
    // STEP 3
    // ============================================

    const commissionRows = await page.getCommissionRows();

    console.log(`✔ Commission rows found: ${commissionRows.length}`);

    // ============================================
    // NO COMMISSION FOUND
    // ============================================

    if (commissionRows.length === 0) {
      console.log("\n⚠ No commission rows found");

      test.skip();

      return;
    }

    // ============================================
    // DESCRIPTION VALIDATION
    // ============================================

    for (const row of commissionRows) {
      console.log("\n============================");
      console.log(`DESC: ${row.description}`);
      console.log("============================");

      // ============================================
      // VALIDATE %
      // ============================================

      const percentageRegex = /\d+(\.\d+)?%/;

      expect(row.description).toMatch(percentageRegex);

      console.log("✔ Commission percentage displayed correctly");

      // ============================================
      // VALIDATE NET WINNINGS
      // ============================================

      const winningsRegex = /Net Winnings of \d+(\.\d+)?/i;

      expect(row.description).toMatch(winningsRegex);

      console.log("✔ Net winnings amount displayed correctly");

      // ============================================
      // VALIDATE MARKET TYPE
      // ============================================

      const marketRegex = /WIN|LOSS|MATCH_ODDS|SET_WINNER|BOOKMAKER/i;

      expect(row.description).toMatch(marketRegex);

      console.log("✔ Market/status displayed correctly");

      // ============================================
      // VALIDATE FORMAT STRUCTURE
      // ============================================

      const fullFormatRegex =
        /^.+\s\/\s.+\s\/\s\d+(\.\d+)?%\sOn\sNet\sWinnings\sof\s\d+(\.\d+)?/i;

      expect(row.description).toMatch(fullFormatRegex);

      console.log("✔ Description formatting is valid");
    }

    console.log("\n🎉 COMMISSION DESCRIPTION VALIDATION PASSED\n");
  });
});

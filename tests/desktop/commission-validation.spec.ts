import { test, expect } from "../../fixtures/auth.fixture";
import { createCommissionValidationPage } from "../../pages/desktop/CommissionValidationPage";

test.describe("[Desktop] Commission Validation", () => {
  test("Validate commission calculations and balances", async ({
    desktopPage, desktopVersion }) => {
    const page = createCommissionValidationPage(desktopPage, desktopVersion);

    console.log("\n🚀 START COMMISSION VALIDATION\n");

    // =============================
    // STEP 1
    // =============================

    await page.openAccountStatement();
    await page.applyLast15DaysFilter();

    // =============================
    // STEP 2
    // =============================

    const rows = await page.getAllRows();

    console.log(`✔ TOTAL ROWS: ${rows.length}`);

    // =============================
    // STEP 3
    // =============================

    const commissionRows = rows.filter((r) =>
      (r.type || "").toLowerCase().includes("commission"),
    );

    // =============================
    // NO COMMISSION FOUND
    // =============================

    if (commissionRows.length === 0) {
      console.log("\n⚠ No commission rows found");
      test.skip();

      return;
    }

    console.log(`\n💰 COMMISSION ROWS FOUND: ${commissionRows.length}\n`);

    // =============================
    // VALIDATION
    // =============================

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      const type = (row.type || "").toLowerCase();

      if (!type.includes("commission")) {
        continue;
      }

      console.log("\n============================");
      console.log(`🔍 COMMISSION ROW INDEX: ${i}`);
      console.log("============================");

      // =============================
      // DESCRIPTION
      // =============================

      const description = row.description;

      console.log(`DESC: ${description}`);

      // =============================
      // EXTRACT %
      // =============================

      const percentMatch = description.match(/(\d+(\.\d+)?)%/);

      const winningsMatch = description.match(/Net Winnings of (\d+(\.\d+)?)/i);

      if (!percentMatch || !winningsMatch) {
        console.log("⚠ Could not extract commission data");

        continue;
      }

      const percent = parseFloat(percentMatch[1]);

      const winnings = parseFloat(winningsMatch[1]);

      const rawCommission = (winnings * percent) / 100;

      const expectedCommission = Math.floor(rawCommission * 100) / 100;

      const actualCommission = row.debit;

      console.log(`NET WIN: ${winnings}`);
      console.log(`PERCENT: ${percent}%`);

      console.log(`EXPECTED COMMISSION: ${expectedCommission}`);

      console.log(`ACTUAL COMMISSION: ${actualCommission}`);

      // =============================
      // VALIDATE COMMISSION
      // =============================

      expect(Math.abs(actualCommission - expectedCommission)).toBeLessThan(0.1);

      console.log("✔ COMMISSION VALIDATED");

      // =============================
      // BALANCE VALIDATION
      // =============================

      const currentBalance = row.balance;

      const previousRow = rows[i + 1];

      if (!previousRow) {
        console.log("⚠ No previous row for balance validation");

        continue;
      }

      const previousBalance = previousRow.balance;

      const expectedBalance = Number(
        (previousBalance - actualCommission).toFixed(2),
      );

      console.log(`PREVIOUS BALANCE: ${previousBalance}`);

      console.log(`CURRENT BALANCE: ${currentBalance}`);

      console.log(`EXPECTED BALANCE: ${expectedBalance}`);

      expect(currentBalance).toBeCloseTo(expectedBalance, 2);

      console.log("✔ BALANCE VALIDATED");
    }

    console.log("\n🎉 COMMISSION VALIDATION COMPLETE\n");
  });
});

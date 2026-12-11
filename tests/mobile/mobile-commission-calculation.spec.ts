import { test } from "../../fixtures/auth.fixture";

import { createMobileCommissionCalculationPage } from "../../pages/mobile/MobileCommissionCalculationPage";

test.describe("📱 Mobile - Commission Calculation Validation", () => {
  test("Verify Commission calculation in Account Statement", async ({
    mobilePage,
    mobileVersion,
  }) => {
    console.log("\n================================");
    console.log("💰 COMMISSION CALCULATION TEST");
    console.log("================================");

    console.log(
      `📱 Running Commission Calculation test against ${mobileVersion.toUpperCase()}`,
    );

    const commissionPage = createMobileCommissionCalculationPage(
      mobilePage,
      mobileVersion,
    );

    await test.step("Navigate to Account Statement", async () => {
      await commissionPage.openMenu();

      await commissionPage.navigateToAccountStatement();

      await commissionPage.verifyPageTitle();
    });

    await test.step("Select Last 15 Days filter", async () => {
      await commissionPage.selectLast15Days();
    });

    await test.step("Validate Commission calculation", async () => {
      await commissionPage.verifyCommissionCalculation();
    });

    console.log("\n================================");
    console.log("✅ COMMISSION CALCULATION COMPLETED");
    console.log("================================\n");
  });
});

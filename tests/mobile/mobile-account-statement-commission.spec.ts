import { test } from "../../fixtures/auth.fixture";
import { MobileAccountStatementCommissionFactory } from "../../pages/mobile/MobileAccountStatementCommissionPage";

test.describe("📱 Mobile - Account Statement Commission Validation", () => {
  test("Verify commission description in Account Statement", async ({
    mobilePage,
    mobileVersion,
  }) => {
    const accountPage = MobileAccountStatementCommissionFactory.create(
      mobilePage,
      mobileVersion,
    );

    console.log("\n📱 ACCOUNT STATEMENT COMMISSION VALIDATION STARTED\n");
    console.log(`📱 UI Version: ${mobileVersion.toUpperCase()}`);

    await test.step("Navigate to Account Statement", async () => {
      await accountPage.openMenu();
      await accountPage.navigateToAccountStatement();
      await accountPage.verifyPageTitle();
    });

    await test.step("Select Last 15 Days filter", async () => {
      await accountPage.selectLast15Days();
    });

    await test.step("Verify commission transaction exists", async () => {
      await accountPage.verifyCommissionDescription();
    });

    console.log("\n✅ COMMISSION VALIDATION COMPLETED\n");
  });
});

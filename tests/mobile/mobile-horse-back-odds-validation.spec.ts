import { test } from "../../fixtures/auth.fixture";
import { MobileBackOddsValidationFactory } from "../../pages/mobile/MobileBackOddsValidationPage";

test.describe("[Mobile] Horse Racing Back Odds Display Validation", () => {
  test("Horse Racing should display only Back Odds", async ({
    mobilePage,
    mobileVersion,
  }) => {
    test.setTimeout(300000);

    // ======================================================
    // CREATE VERSION-SPECIFIC POM
    // ======================================================

    const page = MobileBackOddsValidationFactory.create(
      mobilePage,
      mobileVersion,
    );

    console.log("\n================================");
    console.log("📱 HORSE RACING BACK ODDS VALIDATION");
    console.log(`📱 UI VERSION: ${mobileVersion}`);
    console.log("================================");

    // ======================================================
    // VALIDATE
    // ======================================================

    await page.validateBackOddsFlow();

    console.log("\n✅ BACK ODDS VALIDATION COMPLETED SUCCESSFULLY\n");
  });
});

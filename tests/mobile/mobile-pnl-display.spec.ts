
import { test } from "../../fixtures/auth.fixture";
import { MobilePnLFactory } from "../../pages/mobile/MobilePnLPage";

test.describe("[Mobile] PnL Display Validation", () => {
  test(
    "Validate PnL after placing bet",
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(120000);

      const pnlPage = MobilePnLFactory.create(
        mobilePage,
        mobileVersion,
      );

      console.log("\n==============================");
      console.log("📱 PnL Display Validation");
      console.log(
        `📱 UI Version: ${mobileVersion.toUpperCase()}`,
      );
      console.log("==============================");

      await test.step("Verify page loaded", async () => {
        await pnlPage.verifyPageLoaded();
      });

      await test.step("Navigate to In Play", async () => {
        await pnlPage.navigateToInPlay();
      });

      await test.step(
        "Find available market with odds",
        async () => {
          await pnlPage.findAvailableMarketWithOdd();
        },
      );

      await test.step("Place bet", async () => {
        await pnlPage.placeBet("100");
      });

      await test.step("Verify market PnL", async () => {
        await pnlPage.verifyMarketPnL();
      });

      // Future validations:
      // await pnlPage.openPnLDetails();
      // await pnlPage.verifyBetPnLFormat();

      console.log("\n✅ PnL TEST COMPLETED\n");
    },
  );
});


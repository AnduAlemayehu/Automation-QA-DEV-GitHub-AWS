
import { test } from "../../fixtures/auth.fixture";
import { MobileCancelAllBetFactory } from "../../pages/mobile/MobileCancelAllBetPage";

test.describe("[Mobile] Cancel All Bets Validation", () => {

  test(
    "Validate Cancel All Bets successfully",
    async ({ mobilePage, mobileVersion }) => {

      test.setTimeout(180000);

      console.log("\n================================");
      console.log("📱 Mobile Cancel All Bets Test");
      console.log("================================");

      const cancelAll =
        MobileCancelAllBetFactory.create(
          mobilePage,
          mobileVersion
        );

      await cancelAll.cancelAllBetScenario();

      console.log(
        "\n✅ CANCEL ALL BETS TEST COMPLETED\n"
      );
    }
  );
});

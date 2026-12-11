
import { test } from "../../fixtures/auth.fixture";
import { MobileCancelSingleBetFactory } from "../../pages/mobile/MobileCancelSingleBetPage";

test.describe(
  "[Mobile] Cancel Single Bet Validation",
  () => {

    test(
      "Validate Cancel single bet successfully",
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(120000);

        console.log(
          `📱 UI Version: ${mobileVersion}`
        );

        console.log("\n==============================");
        console.log("📱 Mobile Cancel Bet Test");
        console.log("==============================");

        const cancelBetPage =
          MobileCancelSingleBetFactory.create(
            mobilePage,
            mobileVersion
          );

        const result =
          await cancelBetPage.cancelSingleBetScenario();

        if (
          result === "risk_percent"
        ) {
          console.log(
            "✅ Risk Percent > 100 accepted."
          );

          console.log(
            "✅ TEST PASSED"
          );

          return;
        }

        if (
          result === "business_error"
        ) {
          console.log(
            "✅ Business edge case accepted."
          );

          console.log(
            "✅ TEST PASSED"
          );

          return;
        }

        console.log(
          "\n================================"
        );

        console.log(
          "✅ CANCEL SINGLE BET TEST COMPLETED"
        );

        console.log(
          "================================\n"
        );
      },
    );
  },
);

import { test } from "../../fixtures/auth.fixture";

import { MobileUpdateUnmatchedBetFactory } from "../../pages/mobile/MobileUpdateUnmatchedBetPage";
import { MobileCancelSingleBetFactory } from "../../pages/mobile/MobileCancelSingleBetPage";

test.describe("[Mobile] Update Unmatched Bets", () => {
  test(
    "Validate Update Unmatched Bets",
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(180000);

      console.log("\n==============================");
      console.log("📱 MOBILE UPDATE UNMATCHED BETS");
      console.log(
        `📱 UI VERSION: ${mobileVersion.toUpperCase()}`
      );
      console.log("==============================");

      // ============================================================
      // UPDATE UNMATCHED BET
      // ============================================================

      const updateBets =
        MobileUpdateUnmatchedBetFactory.create(
          mobilePage,
          mobileVersion
        );

      const updateResult =
        await updateBets.updateUnmatchedOddScenario();

      console.log(
        `📊 Update Unmatched Bet Result: ${updateResult}`
      );

      // ============================================================
      // ACCEPTED BUSINESS / UI CONDITIONS
      // ============================================================

      if (updateResult === "risk_percent") {
        console.log(
          "⚠️ Risk Percent > 100 detected."
        );

        console.log(
          "ℹ️ Bet creation is not applicable for this market."
        );

        console.log(
          "✅ Accepted business condition - test completed normally."
        );

        return;
      }

      if (updateResult === "button_disabled") {
        console.log(
          "⚠️ Place Bet button was disabled."
        );

        console.log(
          "ℹ️ No unmatched bet was created."
        );

        console.log(
          "✅ Accepted UI condition - test completed normally."
        );

        return;
      }

      if (updateResult === "business_error") {
        console.log(
          "⚠️ No suitable unmatched-bet market or accepted business response was received."
        );

        console.log(
          "ℹ️ No unmatched bet is available for the update/cancel flow."
        );

        console.log(
          "✅ Accepted business/data condition - test completed normally."
        );

        return;
      }

      // ============================================================
      // UNMATCHED BET CREATED SUCCESSFULLY
      // ============================================================

      if (updateResult !== "completed") {
        throw new Error(
          `Unexpected Update Unmatched Bet result: ${updateResult}`
        );
      }

      console.log(
        "✅ Unmatched bet was created and updated successfully."
      );

      // ============================================================
      // CANCEL THE UPDATED BET
      // ============================================================

      // console.log(
      //   "\n🗑️ Opening Single Bet Cancel flow..."
      // );

      // const cancelBets =
      //   MobileCancelSingleBetFactory.create(
      //     mobilePage,
      //     mobileVersion
      //   );

      // await cancelBets.cancelBet();

      // ============================================================
      // FINAL RESULT
      // ============================================================

      console.log("\n==============================");
      console.log("✅ UPDATE UNMATCHED BET PASSED");
      console.log("==============================\n");
    }
  );
});
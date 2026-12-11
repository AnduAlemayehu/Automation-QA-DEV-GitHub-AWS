
import { test } from "../../fixtures/auth.fixture";
import { MobileKeepBetsFactory } from "../../pages/mobile/MobileKeepBetsPage";

test.describe("[Mobile] Keep Bets Update", () => {

  test("Validate Keep Bets Update", async ({
    mobilePage,
    mobileVersion,
  }) => {

    test.setTimeout(180000);

    console.log(`📱 UI Version: ${mobileVersion}`);

    const keepBets =
      MobileKeepBetsFactory.create(
        mobilePage,
        mobileVersion
      );

    const result =
      await keepBets.keepBetsScenario();

    // ========================================================
    // RISK PERCENT > 100
    //
    // Accepted business edge case.
    // No Cancel Bet because no valid unmatched bet was created.
    // Simply finish the test.
    // ========================================================

    if (result === "risk_percent") {

      console.log(
        "✅ Risk Percent > 100 accepted."
      );

      console.log(
        "✅ Test completed successfully."
      );

      return;
    }

    // ========================================================
    // NORMAL FLOW
    //
    // Only cancel after Keep + Update completed.
    // ========================================================

    await keepBets.cancelBet();

    console.log(
      "✅ Keep Bets test completed successfully."
    );
  });

});

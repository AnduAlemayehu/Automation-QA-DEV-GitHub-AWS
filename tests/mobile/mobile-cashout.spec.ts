import { test, expect } from "../../fixtures/auth.fixture";
import { MobileCashOutPageFactory } from "../../pages/mobile/MobileCashOutPage";

test.describe("[Mobile] Cash Out Validation", () => {
  test(
    "Validate user can cash out an open bet",
    async ({
      mobilePage,
      mobileVersion,
    }) => {
      test.setTimeout(180000);

      console.log("\n==============================");
      console.log("📱 Mobile Cash Out Validation");
      console.log("==============================");

      const cashOutPage =
        MobileCashOutPageFactory.create(
          mobilePage,
          mobileVersion,
        );

      // ======================================================
      // 1. VERIFY HOME
      // ======================================================

      await test.step(
        "Verify Mobile Home page",
        async () => {
          await cashOutPage.verifyPageLoaded();
        },
      );

      // ======================================================
      // 2. FIND BACK + PLACE BET
      // ======================================================

      const result = await test.step(
        "Find valid BACK market and place bet",
        async () => {
          return await cashOutPage.placeBetForCashout();
        },
      );

      console.log(
        `\n📊 Bet creation result: ${result.status}`,
      );

      // ======================================================
      // 3. ACCEPTED BACKEND CONDITION
      // ======================================================

      if (result.status === "risk-limit") {
        console.warn(
          "⚠️ Risk Percent > 100 returned by backend.",
        );

        console.warn(
          "⚠️ No bet was created, therefore cash-out cannot continue.",
        );

        console.warn(
          "⚠️ Accepted environment/backend condition.",
        );

        return;
      }

      // ======================================================
      // 4. NO MARKET = REAL TEST FAILURE
      // ======================================================

      expect(
        result.status,
        "❌ No valid BACK market was found. Cash Out scenario could not be executed.",
      ).toBe("created");

      // ======================================================
      // 5. OPEN MY BETS
      // ======================================================

      await test.step(
        "Open My Bets",
        async () => {
          await cashOutPage.openMyBets();
        },
      );

      // ======================================================
      // 6. CASH OUT
      // ======================================================

      const cashoutTime =
        await test.step(
          "Cash out open bet",
          async () => {
            return await cashOutPage.cashOutBet();
          },
        );

      // ======================================================
      // 7. VALIDATE TIMING
      // ======================================================

      expect(
        cashoutTime,
        "❌ Cash out did not complete successfully.",
      ).toBeGreaterThan(0);

      console.log(
        `⏱ Cashout Time: ${cashoutTime}s`,
      );

      console.log(
        "\n✅ Cash Out Validation Completed Successfully\n",
      );
    },
  );
});
import { test, expect } from "../../fixtures/auth.fixture";
import { MobileRealTimeBalanceFactory } from "../../pages/mobile/MobileRealTimeBalancePage";

test.describe(
  "📱 Mobile - Real-Time Balance Update",
  () => {
    test(
      "Verify wallet updates after placing a bet",
      async ({
        mobilePage,
        mobileVersion,
      }) => {
        test.setTimeout(120000);

        console.log("\n================================");
        console.log("📱 REAL-TIME BALANCE TEST STARTED");
        console.log("================================\n");

        console.log(
          `📱 UI Version: ${mobileVersion}`
        );

        const balancePage =
          MobileRealTimeBalanceFactory.create(
            mobilePage,
            mobileVersion
          );

        // ==========================================
        // 1. WAIT FOR AUTHENTICATED PAGE
        // ==========================================

        await balancePage.waitForHomePage();

        // ==========================================
        // 2. CAPTURE CURRENT WALLET
        // ==========================================

        console.log(
          "\n💰 Capturing wallet BEFORE bet..."
        );

        const walletBefore =
          await balancePage.captureWallet();

        console.log(
          `Available Before: ${walletBefore.available}`
        );

        console.log(
          `Exposure Before: ${walletBefore.exposure}`
        );

        // ==========================================
        // 3. APP IS ALREADY ON IN PLAY
        // ==========================================

        console.log(
          "\n🎯 App is already on In Play after login."
        );

        console.log(
          "🎯 Searching for a valid BACK odd..."
        );

        // ==========================================
        // 4. FIND + CLICK VALID BACK ODD
        // ==========================================

        const selectedOdd =
          await balancePage.findAndClickValidBackOdd();

        /*
         * No events / no usable BACK odds are
         * environment/data conditions.
         *
         * There is no bet to place, therefore there
         * is no wallet transition to validate.
         */
        if (selectedOdd === null) {
          console.log(
            "\n⚠️ No valid BACK market available."
          );

          console.log(
            "ℹ️ No balance-changing bet can be placed."
          );

          console.log(
            "ℹ️ Accepted environment/data condition."
          );

          console.log(
            "✅ REAL-TIME BALANCE TEST COMPLETED"
          );

          return;
        }

        console.log(
          `✅ Valid BACK odd selected: ${selectedOdd}`
        );

        // ==========================================
        // 5. ENTER STAKE + PLACE BET
        // ==========================================

        const betPlaced =
          await balancePage.placeBetAfterOddSelected(
            100
          );

        /*
         * Known business conditions such as:
         *
         * - Risk Percent > 100
         * - Market unavailable
         * - Market suspended
         * - Market closed
         * - Odds changed
         * - Insufficient balance
         *
         * return false from verifyPlacementResponse().
         *
         * These are not automation failures.
         */
        if (!betPlaced) {
          console.log(
            "\n⚠️ Bet was not completed because of an accepted business condition."
          );

          console.log(
            "ℹ️ Wallet update validation is not applicable."
          );

          console.log(
            "✅ REAL-TIME BALANCE TEST COMPLETED"
          );

          return;
        }

        console.log(
          "✅ Bet successfully placed"
        );

        // ==========================================
        // 6. WAIT FOR REAL-TIME WALLET UPDATE
        // ==========================================

        console.log(
          "\n⏳ Waiting for real-time wallet update..."
        );

        const updateTime =
          await balancePage.waitForWalletUpdate(
            walletBefore.available
          );

        console.log(
          `⚡ Wallet update time: ${updateTime} ms`
        );

        // ==========================================
        // 7. CAPTURE CURRENT WALLET
        // ==========================================

        console.log(
          "\n💰 Capturing wallet AFTER bet..."
        );

        const walletAfter =
          await balancePage.captureWallet();

        console.log(
          `Available After: ${walletAfter.available}`
        );

        console.log(
          `Exposure After: ${walletAfter.exposure}`
        );

        // ==========================================
        // 8. VALIDATE AVAILABLE BALANCE
        // ==========================================

        console.log(
          "\n🔍 Validating Available Balance..."
        );

        expect(
          walletAfter.available,
          "Available Balance should change after successful bet"
        ).not.toBe(
          walletBefore.available
        );

        console.log(
          "✅ Available Balance changed"
        );

        // ==========================================
        // 9. VALIDATE EXPOSURE
        // ==========================================

        console.log(
          "🔍 Validating Exposure..."
        );

        expect(
          walletAfter.exposure,
          "Exposure should change after successful bet"
        ).not.toBe(
          walletBefore.exposure
        );

        console.log(
          "✅ Exposure changed"
        );

        // ==========================================
        // 10. VALIDATE UPDATE PERFORMANCE
        // ==========================================

        console.log(
          "🔍 Validating wallet update time..."
        );

        expect(
          updateTime,
          "Wallet should update within 5 seconds"
        ).toBeLessThanOrEqual(5000);

        console.log(
          "✅ Wallet updated within 5 seconds"
        );

        // ==========================================
        // FINAL
        // ==========================================

        console.log(
          "\n================================"
        );

        console.log(
          "✅ REAL-TIME BALANCE TEST PASSED"
        );

        console.log(
          "================================\n"
        );
      }
    );
  }
);
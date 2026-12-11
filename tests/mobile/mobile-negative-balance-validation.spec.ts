
import { test } from '../../fixtures/auth.fixture';

import { MobileNegativeBalancePageFactory } from '../../pages/mobile/MobileNegativeBalancePage';

test.describe(
  '[Mobile] Negative Balance Validation - V1 & V2',
  () => {

    test(
      'Validate available balance never becomes negative during wallet updates',
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(180000);

        const balance =
          MobileNegativeBalancePageFactory.create(
            mobilePage,
            mobileVersion
          );

        console.log('\n================================');
        console.log(
          '💰 MOBILE NEGATIVE BALANCE VALIDATION'
        );
        console.log('================================');

        // ======================================================
        // 1. HOME PAGE
        // ======================================================

        await balance.verifyPageLoaded();

        // ======================================================
        // 2. INITIAL WALLET VALIDATION
        // ======================================================

        const initialWallet =
          await balance.captureWallet();

        console.log('\n📊 INITIAL WALLET');

        console.log(
          `Available : ${initialWallet.available}`
        );

        console.log(
          `Exposure  : ${initialWallet.exposure}`
        );

        await balance.verifyWalletNotNegative();

        // ======================================================
        // 3. NAVIGATE TO IN PLAY
        // ======================================================

        console.log('\n🎯 PLACING BET');

        await balance.navigateToInPlay();

        // ======================================================
        // 4. FIND ANY AVAILABLE BACK MARKET
        // ======================================================

        await balance.navigateToAvailableBackMarket();

        // ======================================================
        // 5. ENTER VALID STAKE
        // ======================================================

        await balance.enterStake(100);

        // ======================================================
        // 6. PLACE BET
        // ======================================================

        await balance.placeBet();

        // ======================================================
        // 7. VALIDATE PLACEMENT RESPONSE
        // ======================================================

        await balance.verifyPlacementSuccessful();

        // ======================================================
        // 8. IMMEDIATE WALLET VALIDATION
        // ======================================================

        console.log(
          '\n📊 WALLET AFTER BET'
        );

        const walletAfterBet =
          await balance.captureWallet();

        console.log(
          `Available : ${walletAfterBet.available}`
        );

        console.log(
          `Exposure  : ${walletAfterBet.exposure}`
        );

        await balance.verifyWalletNotNegative();

        // ======================================================
        // 9. ACCOUNT STATEMENT
        // ======================================================

        console.log(
          '\n🔄 ACCOUNT STATEMENT VALIDATION'
        );

        await balance.openMenu();

        await balance.navigateToAccountStatement();

        await balance.verifyAccountStatementPage();

        // ======================================================
        // 10. RETURN HOME
        // ======================================================

        console.log(
          '\n🏠 RETURNING TO HOME'
        );

        await balance.returnToHome();

        // ======================================================
        // 11. FINAL WALLET VALIDATION
        // ======================================================

        console.log(
          '\n📊 FINAL WALLET VALIDATION'
        );

        const finalWallet =
          await balance.captureWallet();

        console.log(
          `Available : ${finalWallet.available}`
        );

        console.log(
          `Exposure  : ${finalWallet.exposure}`
        );

        await balance.verifyWalletNotNegative();

        console.log('\n================================');
        console.log(
          '✅ NEGATIVE BALANCE TEST COMPLETED'
        );
        console.log('================================\n');
      }
    );
  }
);


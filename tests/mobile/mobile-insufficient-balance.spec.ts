
import { test } from '../../fixtures/auth.fixture';

import { MobileInsufficientBalancePageFactory } from '../../pages/mobile/MobileInsufficientBalancePage';

test.describe(
  '[Mobile] Insufficient Balance Validation',
  () => {

    test(
      'Validate insufficient balance message appears only when stake exceeds available balance',
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(180000);

        const betting =
          MobileInsufficientBalancePageFactory.create(
            mobilePage,
            mobileVersion
          );

        console.log('\n==============================');
        console.log(
          `💰 MOBILE INSUFFICIENT BALANCE TEST - ${mobileVersion.toUpperCase()}`
        );
        console.log('==============================');

        // =====================================================
        // PAGE LOADED
        // =====================================================

        await betting.verifyPageLoaded();

        // =====================================================
        // CAPTURE WALLET
        // =====================================================

        const wallet =
          await betting.captureWallet();

        console.log(
          `Available Balance: ${wallet.available}`
        );

        // Stake guaranteed to exceed available balance
        const invalidStake =
          Math.ceil(wallet.available + 100);

        console.log(
          `Invalid Stake: ${invalidStake}`
        );

        // =====================================================
        // OPEN IN PLAY
        // =====================================================

        await betting.navigateToInPlay();

        // =====================================================
        // FIND AVAILABLE BACK MARKET
        // =====================================================

        await betting.navigateToAvailableBackMarket();

        // =====================================================
        // NEGATIVE VALIDATION
        // =====================================================

        console.log(
          '\n🔹 Validating Insufficient Balance'
        );

        await betting.enterStake(
          invalidStake
        );

        await betting.verifyInsufficientBalance();

        // =====================================================
        // POSITIVE VALIDATION
        // =====================================================

        console.log(
          '\n🔹 Validating Successful Placement'
        );

        await betting.enterStake(100);

        await betting.placeBet();

        await betting.verifyPlacementSuccessful();

        console.log(
          '\n✅ TEST COMPLETED\n'
        );
      }
    );
  }
);

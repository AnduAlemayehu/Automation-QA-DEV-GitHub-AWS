
import { test } from '../../fixtures/auth.fixture';
import { MobileBalanceSettlementPageFactory } from '../../pages/mobile/MobileBalanceSettlementPage';

test.describe(
  '📱 Mobile - Balance Settlement Validation',
  () => {

    test(
      'Ensures all balances are correctly updated once bets are settled',
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(300000);

        const settlementPage =
          MobileBalanceSettlementPageFactory.create(
            mobilePage,
            mobileVersion
          );

        console.log(
          '\n=============================='
        );

        console.log(
          '📱 BALANCE SETTLEMENT TEST STARTED'
        );

        console.log(
          `📱 UI VERSION: ${mobileVersion.toUpperCase()}`
        );

        console.log(
          '==============================\n'
        );

        // =====================================================
        // CAPTURE WALLET
        // =====================================================

        const wallet =
          await settlementPage.captureWallet();
        const walletLedgerBalance = Number(
          (wallet.available + wallet.exposure).toFixed(2),
        );

        console.log(
          `Wallet Ledger Balance Before Navigation: ${walletLedgerBalance}`
        );

        // =====================================================
        // ACCOUNT STATEMENT
        // =====================================================

        await test.step(
          'Navigate to Account Statement',
          async () => {

            await settlementPage.openMenu();

            await settlementPage
              .navigateToAccountStatement();
          }
        );

        // =====================================================
        // WALLET vs STATEMENT BALANCE
        // =====================================================

        await test.step(
          'Validate latest statement balance against wallet balance and exposure',
          async () => {

            await settlementPage
              .validateLatestBalanceMatchesWallet(
                walletLedgerBalance
              );
          }
        );

        // =====================================================
        // WON BET
        // =====================================================

       const lostBetAvailable =
  await settlementPage.validateLatestLostBet();

if (!lostBetAvailable) {
  test.info().annotations.push({
    type: 'Data condition',
    description:
      'No LOST bet was available in the Account Statement; validation skipped.',
  });

  test.skip(
    true,
    'No LOST bet available for validation',
  );
}


        // =====================================================
        // LOST BET
        // =====================================================

        await test.step(
          'Validate latest LOST bet balance calculation',
          async () => {

            await settlementPage
              .validateLatestLostBet();
          }
        );

        console.log(
          '\n=============================='
        );

        console.log(
          '✅ BALANCE SETTLEMENT TEST COMPLETED'
        );

        console.log(
          '==============================\n'
        );
      }
    );
  }
);

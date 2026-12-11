import { test, expect } from '../../fixtures/auth.fixture';
import { createBalanceUpdatePage } from '../../pages/desktop/BalanceUpdatePage';

test.describe(
  '[Desktop] Balance Update Validation After Bet Settlement',
  () => {
    test(
      'Validate balance consistency after settlement',
      async ({ desktopPage, desktopVersion }) => {
        test.setTimeout(90000);

        const balancePage = createBalanceUpdatePage(
          desktopPage,
          desktopVersion,
        );

        console.log('\n==============================');
        console.log('💰 Balance Update Validation');
        console.log('==============================');

        // Verify homepage loaded.
        await balancePage.verifyHomePage();

        // Refresh balances before reading the header values.
        await balancePage.refreshBalance();

        // Capture current wallet values.
        const balances = await balancePage.getWalletValues();

        console.log(
          `💰 Main Balance: ${balances.balance.toFixed(2)}`,
        );
        console.log(
          `📉 Exposure: ${balances.exposure.toFixed(2)}`,
        );
        console.log(
          `🎯 Available To Bet: ${balances.available.toFixed(2)}`,
        );

        // Correct formula:
        // Available To Bet = Main Balance + Exposure
        //
        // The previous formula was incorrect because it used:
        // Exposure + Available To Bet = Main Balance
        const calculatedAvailable = Number(
          (balances.balance + balances.exposure).toFixed(2),
        );

        const displayedAvailable = Number(
          balances.available.toFixed(2),
        );

        // Allow one cent for UI/API rounding.
        expect(
          Math.abs(calculatedAvailable - displayedAvailable),
        ).toBeLessThanOrEqual(0.01);

        console.log(
          `✅ Header balance formula validated: ` +
            `${balances.balance.toFixed(2)} + ` +
            `(${balances.exposure.toFixed(2)}) = ` +
            `${balances.available.toFixed(2)}`,
        );

        // Navigate to Account Statement.
        await balancePage.gotoAccountStatement();

        // Select the required statement period.
        await balancePage.selectLast15Days();

        // Capture the latest settled balance.
        const statementBalance =
          await balancePage.getLatestStatementBalance();

        console.log(
          `📄 Statement Balance: ${statementBalance.toFixed(2)}`,
        );

        // Compare the statement balance with the balance captured before
        // navigation. Allow five cents for settlement/UI rounding or timing.
        const difference = Math.abs(
          statementBalance - balances.balance,
        );

        expect(difference).toBeLessThanOrEqual(0.05);

        console.log(
          `✅ Statement balance is consistent with header balance ` +
            `(difference: ${difference.toFixed(2)})`,
        );
      },
    );
  },
);

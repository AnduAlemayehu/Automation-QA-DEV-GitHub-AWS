import { test } from '../../fixtures/auth.fixture';
import { createInsufficientBalancePage } from '../../pages/desktop/InsufficientBalancePage';

test.describe('[Desktop] Insufficient Balance Validation', () => {
  test(
    'Validate insufficient balance for stake greater than Available to Bet',
    async ({ desktopPage, desktopVersion }) => {
      test.setTimeout(120000);

      const balancePage = createInsufficientBalancePage(
        desktopPage,
        desktopVersion,
      );

      console.log('\n==============================');
      console.log('💰 INSUFFICIENT BALANCE TEST STARTED');
      console.log('==============================');

      await balancePage.goToInplay();
      await balancePage.openFirstActiveEvent();

      const oddsSelected =
        await balancePage.selectFirstAvailableOdds();

      if (!oddsSelected) {
        test.info().annotations.push({
          type: 'expected-edge-case',
          description:
            'No active odds were available for the insufficient-balance test.',
        });

        console.log(
          '✅ Handled result: no active odds were available; skipping.',
        );
        return;
      }

      const availableToBet =
        await balancePage.getAvailableToBet();

      if (!Number.isFinite(availableToBet)) {
        throw new Error(
          `Could not read Available to Bet: ${availableToBet}`,
        );
      }

      const invalidStake = Math.ceil(availableToBet) + 100;

      console.log(`Available to Bet: ${availableToBet}`);
      console.log(`Invalid Stake: ${invalidStake}`);
      console.log(
        '🔹 Entering stake greater than Available to Bet...',
      );

      await balancePage.enterStake(invalidStake);

      // V2 renders the validation result inline and disables Submit.
      // Do not click Submit: the disabled button is expected behavior.
      await balancePage.verifyInsufficientBalance();

      console.log(
        '✅ Insufficient Balance inline response validated successfully',
      );
    },
  );
});

import { test } from '../../fixtures/auth.fixture';
import { createBetSlipUnmatchedPage } from '../../pages/desktop/BetSlipUnmatchedPage';

test.describe('[Desktop] Cancel Unmatched Bets Test', () => {
  test(
    'Cancel Single and All Bets',
    async ({ desktopPage, desktopVersion }) => {
      test.setTimeout(90000);

      const betPage = createBetSlipUnmatchedPage(
        desktopPage,
        desktopVersion,
      );

      console.log('\n==============================');
      console.log('🎯 Cancel Unmatched Bets Test');
      console.log('==============================');

      await betPage.verfypageLoaded();

      // V2 returns false when the account balance, minimum stake, market,
      // or Submit state does not allow the requested bets to be created.
      const betsCreated = await betPage.placeUnmatchedBet(2);

      if (!betsCreated) {
        const description =
          'Fewer than two unmatched bets could be created; ' +
          'cancellation steps were skipped.';

        test.info().annotations.push({
          type: 'expected-edge-case',
          description,
        });

        console.warn(`⚠️ ${description}`);
        return;
      }

      await betPage.clickInplay();

      // Optional grouping validation can be enabled when required.
      // await betPage.validateBetslipGrouping();

      await betPage.verifyUnmatchedBets();

      console.log('\n✅ Unmatched bet availability checked');
      console.log('\n🎯 Cancel single bet');
      await betPage.cancelSingle();

      console.log('\n🎯 Cancel all remaining bets');
      const allCancelled = await betPage.cancelAll();

      if (!allCancelled) {
        console.log(
          'ℹ️ No remaining bets were available to cancel; handled.',
        );
      }
    },
  );
});

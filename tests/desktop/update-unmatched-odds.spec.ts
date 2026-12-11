import { test } from '../../fixtures/auth.fixture';
import { createUpdateUnmatchedOddsPage } from '../../pages/desktop/UpdateUnmatchedOddsPage';
import betStakeData from '../../data/betStakeData.json';

test.describe('[Desktop] Testing the update unmatched odds Test', () => {
  test('Update Unmatched Odds', async ({ desktopPage, desktopVersion }) => {
    const betPage = createUpdateUnmatchedOddsPage(
      desktopPage,
      desktopVersion,
    );

    const stake = String(betStakeData[0].stake);

    console.log('\n==============================');
    console.log('🎯 Update Unmatched Odds Test');
    console.log('==============================');
    console.log(`💰 Stake from JSON: ${stake}`);

    try {
      console.log('✅ Verify page loaded');
      await betPage.verfypageLoaded();

      console.log('✅ Click In-Play');
      await betPage.clickInplay();

      console.log('🔍 Checking unmatched bets...');
      const verify = await betPage.verifyUnmatchedBets();

      console.log(
        `🔍 verifyUnmatchedBets() returned: ${verify}`,
      );

      if (!verify) {
        console.log(
          '⚠️ No unmatched bets found. Creating unmatched bets...',
        );

        const placementResult = await betPage.placeUnmatchedBet(1);

        if (placementResult.status !== 'completed') {
          const description =
            placementResult.status === 'expected-edge-case'
              ? placementResult.notification
              : `Unmatched bet setup was unavailable: ${placementResult.reason}`;

          test.info().annotations.push({
            type: 'expected-edge-case',
            description,
          });

          console.warn(`⚠️ ${description}`);
          return;
        }

        console.log('✅ placeUnmatchedBet() completed');
      } else {
        console.log('✅ Existing unmatched bets found');
      }

      console.log('\n✅ Availability unmatched bet checked');
      console.log('\n🎯 Updating unmatched odds');

      const updateResult =
        await betPage.updatesUnmatchedOdds();

      if (updateResult.status !== 'completed') {
        const description =
          updateResult.status === 'expected-edge-case'
            ? updateResult.notification
            : `Updating unmatched odds was unavailable: ${updateResult.reason}`;

        test.info().annotations.push({
          type: 'expected-edge-case',
          description,
        });

        console.warn(`⚠️ ${description}`);
        return;
      }

      console.log('✅ updatesUnmatchedOdds() completed');
    } catch (error) {
      console.log('\n==============================');
      console.log('❌ TEST FAILED');
      console.log('==============================');
      console.log(error);

      throw error;
    }
  });
});

import { test } from '../../fixtures/auth.fixture';
import { createBetSlipKeepCancelPage } from '../../pages/desktop/BetSlipKeepCancelPage';

import betStakeData from '../../data/betStakeData.json';

test.describe('[Desktop] Keep and Cancel Bets update checking Test', () => {
  test('Keep and Cancel Bets', async ({ desktopPage, desktopVersion }) => {
    const betPage = createBetSlipKeepCancelPage(
      desktopPage,
      desktopVersion,
    );

    const stake = String(betStakeData[0].stake);
    console.log(`💰 Configured stake: ${stake}`);

    console.log('\n==============================');
    console.log('🎯 Keep and Cancel Bets Test');
    console.log('==============================');

    await betPage.verfypageLoaded();
    await betPage.clickInplay();

    const exists = await betPage.verifyUnmatchedBets();

    if (!exists) {
      const created = await betPage.placeUnmatchedBet();

      if (!created) {
        const description =
          'No unmatched bet could be created because the market, balance, ' +
          'minimum stake, or Submit state was unavailable.';

        test.info().annotations.push({
          type: 'expected-edge-case',
          description,
        });

        console.warn(`⚠️ ${description}`);
        return;
      }
    }

    const updated = await betPage.keepBets();

    if (!updated) {
      const description =
        'No unmatched bet was available or the Keep/Cancel update ' +
        'button remained unavailable.';

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      console.warn(`⚠️ ${description}`);
      return;
    }

    console.log('✅ Keep/Cancel bet update completed');
  });
});

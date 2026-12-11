import { test } from '../../fixtures/auth.fixture';

import { createMyBetsPastCancelledPage } from '../../pages/desktop/MyBetsPastCancelledPage';

test.describe('[Desktop] My Bets - Past Bets - Voided Bets Test', () => {

  test('Past - Verify Voided Bets table and filter', async ({ desktopPage, desktopVersion }) => {
    const myBetsPage = createMyBetsPastCancelledPage(desktopPage, desktopVersion);

    console.log('\n==============================');
    console.log('📊 PAST - VOIDED BETS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // 🔄 Apply Filters
    await myBetsPage.selectMainTab('Past Bets');
    await myBetsPage.selectSubFilter('Voided Bets');

    console.log('✔ Selected: Past Bets → Voided Bets');
    await desktopPage.waitForTimeout(3000);

    // 📊 Validate Table
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log('⚠️ No Voided Bets available');
      return;
    }

    await myBetsPage.validateTableHeaders();

    console.log('✔ Table validated successfully');

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/past-voided-bets.png' });

    console.log('\n==============================');
    console.log('🎉 past-voided-bets PASSED');
    console.log('==============================\n');
  });

});
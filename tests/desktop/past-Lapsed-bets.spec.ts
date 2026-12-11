import { test } from '../../fixtures/auth.fixture';

import { createMyBetsPastCancelledPage } from '../../pages/desktop/MyBetsPastCancelledPage';

test.describe('[Desktop] My Bets - Past Bets - Lapsed Bets Test', () => {

  test('Past - Verify Lapsed Bets table and filter', async ({ desktopPage, desktopVersion }) => {
    
    const myBetsPage = createMyBetsPastCancelledPage(desktopPage, desktopVersion);


    console.log('\n==============================');
    console.log('📊 PAST - LAPPED BETS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // 🔄 Apply Filters
    await myBetsPage.selectMainTab('Past Bets');
    await myBetsPage.selectSubFilter('Lapsed Bets');

    console.log('✔ Selected: Past Bets → Lapsed Bets');
    await desktopPage.waitForTimeout(3000);

    // 📊 Validate Table
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log('⚠️ No Lapsed Bets available');
      return;
    }

    await myBetsPage.validateTableHeaders();

    console.log('✔ Table validated successfully');

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/past-lapsed-bets.png' });

    console.log('\n==============================');
    console.log('🎉 past-lapsed-bets PASSED');
    console.log('==============================\n');
  });

});
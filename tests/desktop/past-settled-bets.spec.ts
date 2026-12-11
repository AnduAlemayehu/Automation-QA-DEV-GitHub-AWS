import { test } from '../../fixtures/auth.fixture';

import { createMyBetsPastPage } from '../../pages/desktop/MyBetsPastPage';

test.describe('[Desktop] My Bets - Past Bets - Settled Bets Test', () => {

  test('Past - Verify Settled Bets table and filter', async ({ desktopPage, desktopVersion }) => {
    const myBetsPage = createMyBetsPastPage(desktopPage, desktopVersion);


    console.log('\n==============================');
    console.log('📊 PAST - SETTLED BETS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // 🔄 Apply Filters
    await myBetsPage.selectMainTab('Past Bets');
    await myBetsPage.selectSubFilter('Settled Bets');

    console.log('✔ Selected: Past Bets → Settled Bets');
    await myBetsPage.applyLast15DaysFilter();

    // 📊 Validate Table
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log('⚠️ No Settled Bets available');
      return;
    }

    await myBetsPage.validateTableHeaders();

    console.log('✔ Table validated successfully');

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/past-settled-bets.png' });

    console.log('\n==============================');
    console.log('🎉 past-settled-bets PASSED');
    console.log('==============================\n');
  });

});
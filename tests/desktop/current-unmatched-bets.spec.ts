import { test } from '../../fixtures/auth.fixture';

import { createMyBetsUnmatchedPage } from '../../pages/desktop/MyBetsUnmatchedPage';

test.describe('[Desktop] My Bets - Current Bets - Unmatched Bets Test', () => {

  test('Currents - Verify Unmatched Bets table and filter', async ({ desktopPage, desktopVersion }) => {
    const myBetsPage = createMyBetsUnmatchedPage(desktopPage, desktopVersion);

 

    console.log('\n==============================');
    console.log('📊 CURRENT - UNMATCHED BETS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // 🔄 Apply Filters
    await myBetsPage.selectMainTab('Current Bets');
    await myBetsPage.selectSubFilter('Unmatched Bets');

    console.log('✔ Selected: Current Bets → Unmatched Bets');

    // 📊 Validate Table
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log('⚠️ No Unmatched Bets available');
      return;
    }

    await myBetsPage.validateTableHeaders();

    console.log('✔ Table validated successfully');

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/current-unmatched-bets.png' });

    console.log('\n==============================');
    console.log('🎉 current-unmatched-bets PASSED');
    console.log('==============================\n');
  });

});
import { test } from '../../fixtures/auth.fixture';
import { createMyBetsPage } from '../../pages/desktop/MyBetsPage';

test.describe('[Desktop] My Bets - Current Bets - Matched Bets Test', () => {

  test('Currents - Verify Matched Bets table and filter', async ({ desktopPage, desktopVersion }) => {
    const myBetsPage = createMyBetsPage(desktopPage, desktopVersion);

    console.log('\n==============================');
    console.log('📊 CURRENT - MATCHED BETS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // 🔄 Apply Filters
    await myBetsPage.selectMainTab('Current Bets');
    await myBetsPage.selectSubFilter('Matched Bets');

    console.log('✔ Selected: Current Bets → Matched Bets');

    // 📊 Validate Table
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log('⚠️ No Matched Bets available');
      return;
    }

    await myBetsPage.validateTableHeaders();

    console.log('✔ Table validated successfully');

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/current-matched-bets.png' });

    console.log('\n==============================');
    console.log('🎉 current-matched-bets PASSED');
    console.log('==============================\n');
  });

});
import { test } from '../../fixtures/auth.fixture';
import { createMyBetsPastCancelledPage } from '../../pages/desktop/MyBetsPastCancelledPage';

test.describe('[Desktop] My Bets - Past Bets - Cancelled Bets Test', () => {
  test('Past - Verify Cancelled Bets table and filter', async ({
    desktopPage,
    desktopVersion,
  }) => {
    const myBetsPage = createMyBetsPastCancelledPage(
      desktopPage,
      desktopVersion,
    );

    console.log('\n==============================');
    console.log('📊 PAST - CANCELLED BETS TEST STARTED');
    console.log('==============================');

    // Navigate to My Bets.
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();

    // Apply the required filters.
    await myBetsPage.selectMainTab('Past Bets');
    await myBetsPage.selectSubFilter('Cancelled Bets');
    await myBetsPage.selectLast15Days();

    console.log(
      '✔ Selected: Past Bets → Cancelled Bets → Last 15 days',
    );

    // Wait for the filter request and UI state to settle.
    await desktopPage.waitForLoadState('domcontentloaded').catch(() => {});
    await desktopPage.waitForTimeout(1000);

    // validateTableRows() must return true when the application displays
    // "No Bets Found." because no cancelled bets is a valid result.
    const hasData = await myBetsPage.validateTableRows();

    if (!hasData) {
      console.log(
        '⚠️ No Cancelled Bets available in the last 15 days',
      );
      return;
    }

    // Validate headers only when a table with data is displayed.
    await myBetsPage.validateTableHeaders();

    console.log('✔ Cancelled-bets table validated successfully');

    await desktopPage.screenshot({
      path: 'screenshots/past-cancelled-bets.png',
      fullPage: true,
    });

    console.log('\n==============================');
    console.log('🎉 past-cancelled-bets PASSED');
    console.log('==============================\n');
  });
});

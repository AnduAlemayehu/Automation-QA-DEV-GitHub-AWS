import { test, expect } from '../../fixtures/auth.fixture';
import { createBetProfitlossPage } from '../../pages/desktop/BetProfitlossPage';

test.describe('[Desktop] Betting by Market dropdown Profit & Loss Validation Test', () => {

  test('Validate bet filtering, by Market breakdown & Download', async ({ desktopPage, desktopVersion }) => {

    const pnlPage = createBetProfitlossPage(desktopPage, desktopVersion);

    console.log('\n==============================');
    console.log('📊 Start Profit & Loss Validation');
    console.log('==============================');

    // ✅ Navigate directly (after login handled in fixture)
    await pnlPage.gotoPnLPage();

    // ✅ Apply filter (Last 15 days)
    const loadTime = await pnlPage.selectDateRange('Last 15 days');

    console.log(`⏱ Load Time: ${loadTime/1000} s`);
    if (loadTime > 3000) {
      console.warn('⚠️ Warning: Load time exceeded 3 seconds');
    }

    // ✅ Validate main table (columns, rows, data)
    await pnlPage.validateMainTable();

    // ✅ Expand first market
    await pnlPage.expandFirstMarket();

    // ✅ Validate breakdown
    await pnlPage.validateBreakdownTable();

    // ✅ Export Excel
    const downloaded = await pnlPage.exportExcel();

    expect(downloaded).toBeTruthy();

    console.log('✅ Profit & Loss Validation Test Completed');
  });

});
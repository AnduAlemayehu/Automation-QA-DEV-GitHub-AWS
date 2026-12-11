import { test, expect } from '../../fixtures/auth.fixture';
import { createMyBetsPage } from '../../pages/desktop/MyBetsPage';
import { createMyBetsPastPage } from '../../pages/desktop/MyBetsPastPage';
import * as fs from 'fs';

test.describe('[Desktop] My Bets - Download XLS Test', () => {

  test('Verify My Bets download in XLS format', async ({ desktopPage, desktopVersion }) => {
    
    const myBetsPage = createMyBetsPage(desktopPage, desktopVersion);
    const myBetsPastPage = createMyBetsPastPage(desktopPage, desktopVersion);


    console.log('\n==============================');
    console.log('📥 My Bets - DOWNLOAD XLS TEST STARTED');
    console.log('==============================');

    // 📄 Navigate
    await myBetsPage.navigateToMyBets();
    await myBetsPage.verifyPageLoaded();
  


     // 🔄 Apply Filters
    await myBetsPastPage.selectMainTab('Past Bets');
    await myBetsPastPage.selectSubFilter('Settled Bets');

    // ✅ Apply filter (Last 15 days)
   await myBetsPage.selectDateRange('Last 15 days');
    // ✅ Verify Download Option Visible
    await myBetsPage.waitForTableToLoad(); // Ensure table is loaded before checking download
    await myBetsPage.verifyDownloadAvailable();
    console.log('✔ Download option is visible');

    // ⬇️ Download File
    const { fileName, filePath } = await myBetsPage.downloadExcel();

    // ✅ Validate file name
    expect(fileName).toMatch(/\.xls|\.xlsx/);
    console.log('✔ File format is correct');

    // ✅ Validate file exists
    expect(filePath).not.toBeNull();
    expect(fs.existsSync(filePath!)).toBeTruthy();
    console.log('✔ File downloaded successfully');

    // ✅ Basic file size check (not empty)
    const stats = fs.statSync(filePath!);
    expect(stats.size).toBeGreaterThan(0);
    console.log(`✔ File size: ${stats.size} bytes`);

    // 📸 Screenshot
    await desktopPage.screenshot({ path: 'screenshots/My Bets - DOWNLOAD XLS.png' });

    console.log('\n==============================');
    console.log('🎉 My Bets - DOWNLOAD XLS PASSED');
    console.log('==============================\n');
  });

});
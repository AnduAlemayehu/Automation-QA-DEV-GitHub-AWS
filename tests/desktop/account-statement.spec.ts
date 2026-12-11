import { test } from '../../fixtures/auth.fixture'

import { createAccountStatementPage } from '../../pages/desktop/AccountStatementPage';


test.describe('[Desktop] Account Statement Test', () => {

  test('Verify complete and accurate transaction details', async ({ desktopPage, desktopVersion }) => {

    const accountPage = createAccountStatementPage(desktopPage, desktopVersion);


console.log('\n==============================');
console.log('📊 ACCOUNT STATEMENT TEST STARTED');
console.log('==============================');

    // 📄 Navigate
    await accountPage.navigateToAccountStatement();
    await accountPage.filterByLast15Days();
    await accountPage.verifyPageLoaded();

    // ✅ Validations
    await accountPage.verifyColumnsDisplayed();
    await accountPage.verifyTransactionsExist();
    await accountPage.verifyFirstRowStructure();
    await accountPage.verifyBalanceFlow();

console.log('\n==============================');
console.log('🎉 ALL ACCOUNT STATEMENT VALIDATIONS PASSED');
console.log('==============================\n');

  });

});
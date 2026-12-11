import { test } from '../../fixtures/auth.fixture';

import {
  createMobileAccountStatementPage,
} from '../../pages/mobile/MobileAccountStatementPage';

test.describe('📱 Mobile - Account Statement Test', () => {

  test(
    'Verify Account Statement page displays correct data',
    async ({
      mobilePage,
      mobileVersion,
    }) => {

      const accountPage =
        createMobileAccountStatementPage(
          mobilePage,
          mobileVersion,
        );

      console.log('\n📱 ACCOUNT STATEMENT TEST STARTED');
      console.log(`📱 Detected UI Version: ${mobileVersion}\n`);

      await test.step(
        'Navigate to Account Statement',
        async () => {

          await accountPage.openMenu();

          await accountPage.navigateToAccountStatement();

          await accountPage.verifyPageTitle();
        },
      );

      await test.step(
        'Validate filter dropdown',
        async () => {
          await accountPage.selectLast15Days();
        },
      );

      await test.step(
        'Validate table headers',
        async () => {
          await accountPage.verifyTableHeaders();
        },
      );

      await test.step(
        'Validate transaction data exists',
        async () => {
          await accountPage.verifyTransactionExists();
        },
      );

      console.log('\n✅ ACCOUNT STATEMENT TEST COMPLETED\n');
    },
  );

});
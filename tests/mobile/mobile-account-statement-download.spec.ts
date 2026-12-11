import { test } from '../../fixtures/auth.fixture';

import {
  MobileVersionDetector,
} from '../../pages/mobile/version/MobileVersionDetector';

import {
  createMobileAccountStatementDownloadPage,
} from '../../pages/mobile/MobileAccountStatementDownloadPage';


test.describe(
  '📱 Mobile - Account Statement Filter & Export Test',
  () => {

    test(
      'Validate filter and export functionality',
      async ({ mobilePage }) => {

        console.log(
          '\n================================'
        );

        console.log(
          '📱 FILTER & EXPORT TEST STARTED'
        );

        console.log(
          '================================\n'
        );


        // ----------------------------------------
        // Detect deployed UI version
        // ----------------------------------------

        const versionDetector =
          new MobileVersionDetector(
            mobilePage
          );

        const version =
          await versionDetector.detect();


        console.log(
          `📱 Detected UI Version: ${version.toUpperCase()}`
        );


        // ----------------------------------------
        // Create version-specific POM
        // ----------------------------------------

        const accountPage =
          createMobileAccountStatementDownloadPage(
            mobilePage,
            version
          );


        // ----------------------------------------
        // Navigate to Account Statement
        // ----------------------------------------

        await test.step(
          'Navigate to Account Statement',
          async () => {

            await accountPage.openMenu();

            await accountPage
              .navigateToAccountStatement();

            await accountPage
              .verifyPageTitle();
          }
        );


        // ----------------------------------------
        // Apply filter
        // ----------------------------------------

        await test.step(
          'Apply filter (Last 15 days)',
          async () => {

            await accountPage
              .selectLast15Days();
          }
        );


        // ----------------------------------------
        // Verify transactions
        // ----------------------------------------

        await test.step(
          'Verify transactions exist',
          async () => {

            await accountPage
              .verifyTransactionsExist();
          }
        );


        // ----------------------------------------
        // Export
        // ----------------------------------------

        await test.step(
          'Export file and verify download',
          async () => {

            await accountPage
              .exportFile();
          }
        );


        console.log(
          '\n================================'
        );

        console.log(
          `✅ ${version.toUpperCase()} ACCOUNT STATEMENT EXPORT TEST COMPLETED`
        );

        console.log(
          '================================\n'
        );
      }
    );

  }
);
import { test } from "../../fixtures/auth.fixture";

import { createAccountStatementFilterPage } from "../../pages/desktop/AccountStatementFilterPage";

test.describe(
  "[Desktop] Account Statement - Filter & Download Test",
  () => {
    test.setTimeout(120000);

    test(
      "Verify date filter and Excel download consistency",
      async ({ desktopPage, desktopVersion }) => {
        console.log(
          `🖥 Account Statement test running against ${desktopVersion.toUpperCase()} UI`,
        );

        const accountPage =
          createAccountStatementFilterPage(
            desktopPage,
            desktopVersion,
          );

        console.log("\n==============================");
        console.log(
          "📊 ACCOUNT STATEMENT FILTER & DOWNLOAD TEST STARTED",
        );
        console.log("==============================");

        await test.step(
          "Navigate to Account Statement",
          async () => {
            await accountPage.navigateToAccountStatement();
            await accountPage.verifyPageLoaded();
          },
        );

        await test.step(
          "Apply 15-day date filter",
          async () => {
            await accountPage.setCustomDateRange(15);
          },
        );

        const uiTransactions = await test.step(
          "Extract and validate UI transactions",
          async () => {
            const transactions =
              await accountPage.getTransactionsFromTable();

            await accountPage.verifyTransactionsWithinDays(
              transactions,
              30,
            );

            await accountPage.verifyNoDuplicateTransactions(
              transactions,
            );

            return transactions;
          },
        );

        const filePath = await test.step(
          "Download Excel statement",
          async () => {
            return accountPage.downloadExcel();
          },
        );

        const fileTransactions = await test.step(
          "Parse Excel statement",
          async () => {
            return accountPage.parseExcelFile(filePath);
          },
        );

        await test.step(
          "Compare UI transactions with Excel",
          async () => {
            await accountPage.compareUiWithFile(
              uiTransactions,
              fileTransactions,
            );
          },
        );

        console.log("\n==============================");
        console.log(
          "🎉 FILTER & DOWNLOAD VALIDATION PASSED",
        );
        console.log("==============================\n");
      },
    );
  },
);

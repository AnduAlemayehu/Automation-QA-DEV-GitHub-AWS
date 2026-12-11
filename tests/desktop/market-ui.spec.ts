import { test } from '../../fixtures/auth.fixture';

import { createMarketUiPage } from '../../pages/desktop/MarketUiPage';

test.describe(
  '[Desktop] Market Page UI Validation',
  () => {

    test(
      '[Desktop] Verify Market Page UI Components',
      async ({ desktopPage, desktopVersion }) => {

        test.setTimeout(60000);

        const marketPage =
          createMarketUiPage(desktopPage, desktopVersion);

        // Open market page
        await marketPage.openMarketPage();

        // Validate UI
        await marketPage.validateMarketPageUI();
      }
    );
  }
);
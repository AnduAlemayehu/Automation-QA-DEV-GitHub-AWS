import { test } from "../../fixtures/auth.fixture";
import { createMarketSortingPage } from "../../pages/desktop/MarketSortingPage";

test.describe(
  "[Desktop] Market Sorting Validation",
  () => {

    test(
      "[Desktop] Verify Market Sorting by Name & Volume",
      async ({ desktopPage, desktopVersion }) => {

        test.setTimeout(90000);

        const marketSortingPage =
          createMarketSortingPage(desktopPage, desktopVersion);

        // await marketSortingPage.openInPlay();

        await marketSortingPage.validateNameSorting();

        await marketSortingPage.validateVolumeSorting();
      }
    );
  }
);
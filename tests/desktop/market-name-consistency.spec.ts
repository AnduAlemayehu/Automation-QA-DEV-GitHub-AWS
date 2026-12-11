import { test } from "../../fixtures/auth.fixture";
import { createMarketConsistencyPage } from "../../pages/desktop/MarketConsistencyPage";

test.describe(
  "[Desktop] Market & Team Name Consistency",
  () => {

    test(
      "Validate Event, Market and Team names between Event Page and Bet Slip",
      async ({ desktopPage, desktopVersion }) => {

        const marketPage =
          createMarketConsistencyPage(desktopPage, desktopVersion);

        console.log("\n==============================");
        console.log("🎯 MARKET CONSISTENCY TEST");
        console.log("==============================");

        // Step 1
        await marketPage.goToInplay();

        // Step 2
        await marketPage.openFirstEvent();

        // Step 3
        const data =
          await marketPage.captureEventSelection();

        // Step 4
        await marketPage.selectFirstOdds();

        // Step 5
        await marketPage.verifyBetSlip(data);
      }
    );
  }
);
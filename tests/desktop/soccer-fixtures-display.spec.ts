import { test }
from "../../fixtures/auth.fixture";

import { createSoccerFixturesDisplayPage }
from "../../pages/desktop/SoccerFixturesDisplayPage";

test.describe(
  "[Desktop] Soccer Fixtures Display Validation",
  () => {

    test(
      "Verify Display of Soccer Fixtures (Today & Tomorrow)",
      async ({
        desktopPage, desktopVersion }) => {

        test.setTimeout(
          300000
        );

        const page =
          createSoccerFixturesDisplayPage(desktopPage, desktopVersion);

        console.log(
          "\n🚀 START SOCCER FIXTURES VALIDATION\n"
        );

        // ====================================
        // TODAY
        // ====================================

        await page.openSoccerFixtures();

        await page.openTodayFixture();

        await page.openFirstEvent();

        await page.validateTodayEvent();

        // ====================================
        // TOMORROW
        // ====================================

        await page.returnToFixtures();

        await page.openTomorrowFixture();

        await page.openFirstEvent();

        await page.validateTomorrowEvent();


        

        console.log(
          "\n✅ SOCCER FIXTURES VALIDATION COMPLETED SUCCESSFULLY\n"
        );
      }
    );
  }
);
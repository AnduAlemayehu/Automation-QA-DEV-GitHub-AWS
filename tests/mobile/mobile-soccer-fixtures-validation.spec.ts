
import { test } from "../../fixtures/auth.fixture";
import { MobileSoccerFixturesPageFactory } from "../../pages/mobile/MobileSoccerFixturesPage";

test.describe(
  "[Mobile] Soccer Fixtures Display Validation",
  () => {
    test(
      "Verify Display of Soccer Fixtures (Today & Tomorrow)",
      async ({ mobilePage, mobileVersion }) => {
        test.setTimeout(300000);

        const page =
          MobileSoccerFixturesPageFactory.create(
            mobilePage,
            mobileVersion
          );

        console.log(
          "\n🚀 START SOCCER FIXTURES VALIDATION\n"
        );

        // ============================================
        // TODAY
        // ============================================

        await page.openSoccerFixtures();

        await page.openTodayFixture();

        await page.openFirstEvent();

        await page.validateTodayEvent();

        // ============================================
        // RETURN TO FIXTURES
        // ============================================

        await page.returnToFixtures();

        // ============================================
        // TOMORROW
        // ============================================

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


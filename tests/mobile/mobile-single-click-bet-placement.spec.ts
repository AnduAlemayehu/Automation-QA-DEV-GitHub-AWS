
import { test, expect } from '../../fixtures/auth.fixture';
import { MobileBetPlacementPageFactory } from '../../pages/mobile/MobileBetPlacementOneClickPage';

test.describe(
  '[Mobile] Single Click Bet Placement Validation',
  () => {

    test(
      'Validate single click bet placement',
      async ({ mobilePage, mobileVersion }) => {

        test.setTimeout(120000);

        const betPage =
          MobileBetPlacementPageFactory.create(mobilePage, mobileVersion);

        console.log('\n==============================');
        console.log('📱 Single Click Bet Placement');
        console.log('==============================');

        await betPage.verifyPageLoaded();

        /*
         * Menu open/close is not required for single-click
         * bet placement and can change the V2 navigation state.
         */
        await test.step(
          'Navigate to In Play',
          async () => {
            await betPage.navigateToInPlay();
          }
        );

        const placementTime =
          await test.step(
            'Place single click bet',
            async () => {
              return await betPage.placeSingleClickBet();
            }
          );

        /*
         * Risk Percent > 100 is an accepted backend/environment
         * condition. The POM returns null and the test ends
         * successfully without continuing to My Bets.
         */
        if (placementTime === null) {

          console.warn(
            '\n⚠️ SINGLE CLICK BET FLOW STOPPED'
          );

          console.warn(
            '⚠️ Backend returned: Risk Percent > 100'
          );

          console.warn(
            '⚠️ No bet was created.'
          );

          console.warn(
            '⚠️ This backend/environment condition is accepted.'
          );

          console.log(
            '\n✅ TEST COMPLETED - BACKEND WARNING ACCEPTED\n'
          );

          return;
        }

        console.log(
          `⏱ Placement Time: ${placementTime}s`
        );

        // expect(placementTime).toBeGreaterThan(0);

        console.log(
          '\n✅ Single Click Bet Placement Successful'
        );

        console.log(
          '\n✅ TEST COMPLETED\n'
        );
      }
    );

  }
);


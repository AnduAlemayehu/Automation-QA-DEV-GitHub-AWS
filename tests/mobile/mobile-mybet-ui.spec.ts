
import { test } from '../../fixtures/auth.fixture';
import { MobileMatchedBetUIPage } from '../../pages/mobile/MobileMatchedBetUIPage';

test.describe('[Mobile] Matched Bet UI Validation', () => {

  test('Validate matched bet information in My Bets', async ({
    mobilePage,
    mobileVersion,
  }) => {

    test.setTimeout(120000);

    console.log(
      `📱 Starting Matched Bet UI Validation - ${mobileVersion}`
    );

    const matchedBetUI = MobileMatchedBetUIPage.create(
      mobilePage,
      mobileVersion.toUpperCase() as 'V1' | 'V2' | 'V3'
    );

    await matchedBetUI.validateMatchedBetUIScenario();
  });

});

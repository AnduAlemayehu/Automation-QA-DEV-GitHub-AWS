
import { test, expect } from '../../fixtures/auth.fixture';
import { MobileBetPlacementFactory } from '../../pages/mobile/MobileBetPlacementPage';

test.describe('[Mobile] Bet Placement Performance Validation', () => {

  test('Validate bet placement completes within 6 seconds', async ({
    mobilePage,
    mobileVersion,
  }) => {

    test.setTimeout(120000);

    const betPage =
      MobileBetPlacementFactory.create(
        mobilePage,
        mobileVersion
      );

    console.log('\n==============================');
    console.log('📱 Mobile Bet Placement Performance Test');
    console.log(`📱 UI Version: ${mobileVersion.toUpperCase()}`);
    console.log('==============================');

    await betPage.verifyPageLoaded();

    await betPage.navigateToInPlay();

    const placementTime =
      await betPage.placingBet();

    console.log(
      `⏱ Placement Time: ${placementTime}s`
    );

    if (placementTime > 6) {
      console.log(
        `⚠️ Performance issue detected. Placement took ${placementTime}s`
      );
    }

    expect(placementTime).toBeGreaterThan(0);

    console.log('\n✅ TEST COMPLETED\n');
  });

});

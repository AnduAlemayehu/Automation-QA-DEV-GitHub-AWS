
import { test } from '../../fixtures/auth.fixture';
import { MobileAutoSuspendMarketPageFactory } from '../../pages/mobile/auto-suspend/MobileAutoSuspendMarketPage';

test.describe('[Mobile] Auto Suspend and Hide Validation', () => {

  test('Validate suspended/closed markets open with correct status', async ({
    mobilePage,
    mobileVersion,
  }) => {

    test.setTimeout(300000);

    const page =
      MobileAutoSuspendMarketPageFactory.create(
        mobilePage,
        mobileVersion
      );

    console.log('\n==============================');
    console.log('📱 Mobile Auto Suspend Validation');
    console.log(`📱 UI VERSION: ${mobileVersion.toUpperCase()}`);
    console.log('==============================');

    await page.validateAutoSuspendFlow();

    console.log('\n✅ TEST COMPLETED\n');
  });

});

import { test } from '../../fixtures/auth.fixture';
import { MobileEventLimitFactory } from '../../pages/mobile/MobileEventLimitPage';

test.describe('[Mobile] Event Limit Per Page Validation', () => {
  test(
    'Validate maximum 75 events displayed per page',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(120000);

      const eventPage = MobileEventLimitFactory.create(
        mobilePage,
        mobileVersion,
      );

      console.log('\n==============================');
      console.log('📱 Event Limit Validation');
      console.log(`📱 UI Version: ${mobileVersion.toUpperCase()}`);
      console.log('==============================');

      await test.step('Verify page loaded', async () => {
        await eventPage.verifyPageLoaded();
      });

      await test.step('Navigate to In Play', async () => {
        await eventPage.navigateToInPlay();
      });

      await test.step('Validate event limit', async () => {
        await eventPage.validateEventLimit();
      });

      console.log('\n✅ TEST COMPLETED\n');
    },
  );
});
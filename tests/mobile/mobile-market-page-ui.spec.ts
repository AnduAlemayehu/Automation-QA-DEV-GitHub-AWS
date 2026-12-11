import { test } from '../../fixtures/auth.fixture';
import { MobileMarketPageUIFactory } from '../../pages/mobile/MobileMarketPageUIPage';

test.describe('[Mobile] Market Page UI Validation', () => {
  test(
    'Validate Market Page UI',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(300000);

      console.log('\n==============================');
      console.log('📱 Mobile Market Page UI Validation');
      console.log(`📱 UI VERSION: ${mobileVersion}`);
      console.log('==============================');

      const page = MobileMarketPageUIFactory.create(
        mobilePage,
        mobileVersion,
      );

      await page.validateMarketPageUI();

      console.log('\n✅ TEST COMPLETED\n');
    },
  );
});
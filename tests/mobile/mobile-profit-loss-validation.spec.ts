
import { test } from '../../fixtures/auth.fixture';
import { MobileProfitLossFactory } from '../../pages/mobile/MobileProfitLossPage';

test.describe('📱 Mobile - Profit & Loss Test', () => {
  test(
    'Verify Betting Profit and Loss data is calculated accurately',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(300000);

      console.log('\n==============================');
      console.log('📱 PROFIT & LOSS TEST STARTED');
      console.log(`📱 UI VERSION: ${mobileVersion}`);
      console.log('==============================');

      const profitLossPage = MobileProfitLossFactory.create(
        mobilePage,
        mobileVersion,
      );

      await test.step('Navigate to Profit & Loss', async () => {
        await profitLossPage.openMenu();
        await profitLossPage.navigateToProfitLoss();
        await profitLossPage.verifyPageTitle();
      });

      await test.step(
        'Validate date filter supports 15 days',
        async () => {
          await profitLossPage.selectLast15Days();
        },
      );

      await test.step('Validate PnL columns displayed', async () => {
        await profitLossPage.verifyPnLHeaders();
      });

      await test.step(
        'Validate market and PnL data exists',
        async () => {
          await profitLossPage.verifyMarketsExist();
          await profitLossPage.verifyPnLValues();
        },
      );

      await test.step(
        'Validate detailed PnL breakdown',
        async () => {
          await profitLossPage.openFirstMarket();
          await profitLossPage.verifyDetailedPnLBreakdown();
        },
      );

      console.log('\n✅ PROFIT & LOSS TEST COMPLETED\n');
    },
  );
});


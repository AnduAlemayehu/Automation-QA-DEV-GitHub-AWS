import { test } from '../../fixtures/auth.fixture';
import { MobileLoadMarketFactory } from '../../pages/mobile/MobileMarketLoadPage';

test.describe('Mobile - Market Loading Page', () => {
  test(
    'User should see InPlay events and measure market loading speed',
    async ({
      mobilePage,
      mobileVersion,
    }) => {
      console.log('');
      console.log('======================================');
      console.log('📱 MOBILE MARKET LOADING PERFORMANCE TEST');
      console.log('======================================');

      console.log(
        `📱 DEPLOYED MOBILE VERSION: ${mobileVersion.toUpperCase()}`,
      );

      // ==========================================
      // CREATE VERSION-SPECIFIC POM
      // ==========================================

      const loadMarketPage =
        MobileLoadMarketFactory.create(
          mobilePage,
          mobileVersion,
        );

      // ==========================================
      // 1. OPEN INPLAY + MEASURE SPEED
      // ==========================================

      console.log('');
      console.log('🚀 STARTING INPLAY LOAD TEST');

      const inplayResult =
        await loadMarketPage.openAndMeasureLoadTime();

      // ==========================================
      // STOP IF NO EVENTS
      // ==========================================

      if (inplayResult.events.length === 0) {
        console.warn(
          '⚠️ No InPlay events available. Market load test skipped.',
        );

        test.info().annotations.push({
          type: 'InPlayLoadTime',
          description: `${inplayResult.loadTime} seconds`,
        });

        test.info().annotations.push({
          type: 'MarketLoadTime',
          description: 'Skipped - no InPlay events available',
        });

        return;
      }

      // ==========================================
      // 2. OPEN EVENT + MEASURE MARKET SPEED
      // ==========================================

      console.log('');
      console.log('⚡ STARTING MARKET LOAD TEST');

      const marketSpeed =
        await loadMarketPage.measureMarketLoadTime();

      // ==========================================
      // PERFORMANCE REPORT
      // ==========================================

      console.log('');
      console.log('======================================');
      console.log('📊 MARKET PERFORMANCE REPORT');
      console.log('======================================');

      console.log(
        `📱 Version       : ${mobileVersion.toUpperCase()}`,
      );

      console.log(
        `⏱ InPlay Speed   : ${inplayResult.loadTime} seconds`,
      );

      console.log(
        `⚡ Market Speed   : ${marketSpeed} seconds`,
      );

      console.log(
        `📊 Events Found   : ${inplayResult.events.length}`,
      );

      // ==========================================
      // ALLURE / PLAYWRIGHT ANNOTATIONS
      // ==========================================

      test.info().annotations.push({
        type: 'MobileVersion',
        description: mobileVersion.toUpperCase(),
      });

      test.info().annotations.push({
        type: 'InPlayLoadTime',
        description: `${inplayResult.loadTime} seconds`,
      });

      test.info().annotations.push({
        type: 'MarketLoadTime',
        description: `${marketSpeed} seconds`,
      });

      console.log('');
      console.log('✅ MOBILE MARKET LOADING TEST COMPLETED');
      console.log('======================================');
    },
  );
});

import { test } from '../../fixtures/auth.fixture';

import { MobileLoadMarketPageFactory } from '../../pages/mobile/MobileLoadMarketPage';

test.describe(
  'Mobile - Market Loading Page',
  () => {

    test(
      'User should see market loaded events click',
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        console.log('');
        console.log(
          '======================================',
        );
        console.log(
          '📱 MOBILE MARKET LOAD PERFORMANCE TEST',
        );
        console.log(
          '======================================',
        );

        console.log(
          `📱 DEPLOYED MOBILE VERSION: ${
            mobileVersion.toUpperCase()
          }`,
        );

        // ============================================
        // CREATE VERSION-SPECIFIC POM
        // ============================================

        const loadMarketPage =
          MobileLoadMarketPageFactory.create(
            mobilePage,
            mobileVersion,
          );

        // ============================================
        // 1. INPLAY PERFORMANCE
        // ============================================

        console.log('');
        console.log(
          '🚀 Measuring InPlay loading...',
        );

        const inplaySpeed =
          await loadMarketPage
            .openAndMeasureLoadTime();

        // ============================================
        // 2. MARKET PERFORMANCE
        // ============================================

        console.log('');
        console.log(
          '🚀 Measuring Market loading...',
        );

        const marketSpeed =
          await loadMarketPage
            .measureMarketLoadTime();

        // ============================================
        // PERFORMANCE REPORT
        // ============================================

        console.log('');
        console.log(
          '--- Performance Report ---',
        );

        console.log(
          '📱 Version:',
          mobileVersion.toUpperCase(),
        );

        console.log(
          '⚡ InPlay Speed:',
          `${inplaySpeed.loadTime}s`,
        );

        console.log(
          '⚡ Market Speed:',
          `${marketSpeed}s`,
        );

        console.log(
          '⚽ Events:',
          inplaySpeed.events.length,
        );

        // ============================================
        // ALLURE ANNOTATION
        // ============================================

        test.info().annotations.push({
          type: 'MarketLoadTime',
          description: `${marketSpeed} seconds`,
        });

        test.info().annotations.push({
          type: 'InPlayLoadTime',
          description: `${inplaySpeed.loadTime} seconds`,
        });

        console.log('');
        console.log(
          '======================================',
        );
        console.log(
          '✅ MOBILE MARKET LOAD TEST COMPLETED',
        );
        console.log(
          '======================================',
        );
      },
    );
  },
);

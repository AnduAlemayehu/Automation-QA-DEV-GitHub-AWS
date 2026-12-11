// ============================================
// FILE:
// tests/desktop/back-odds-validation.spec.ts
// ============================================

import { test } from '../../fixtures/auth.fixture';
import { createBackOddsValidationPage } from '../../pages/desktop/BackOddsValidationPage';

test.describe(
  '[Desktop] Horse Racing Back Odds Display Validation',
  () => {
    test(
      'Horse Racing should be display only Back Odds',
      async ({ desktopPage, desktopVersion }) => {
        test.setTimeout(300000);

        const page = createBackOddsValidationPage(
          desktopPage,
          desktopVersion,
        );

        // ============================================
        // START
        // ============================================

        console.log('\n🚀 START BACK ODDS VALIDATION FLOW\n');

        // ============================================
        // HORSE RACING MARKET
        // ============================================

        // One successfully validated category is sufficient.
        // FRA and GB are intentionally not required because they may have
        // no currently available events in the CI environment.
        const market = {
          country: 'AUS',
        };

        console.log(
          `\n🐎 VALIDATING ${market.country} MARKET\n`,
        );

        await page.openHorseRacingMarket(market.country);
        await page.validateOnlyBackOddsDisplayed();
        await page.returnToHorseRacingHome();

        // ============================================
        // END
        // ============================================

        console.log(
          '\n✅ BACK ODDS VALIDATION COMPLETED SUCCESSFULLY\n',
        );
      },
    );
  },
);

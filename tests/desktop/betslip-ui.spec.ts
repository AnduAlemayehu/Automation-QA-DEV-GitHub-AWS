import { test } from '../../fixtures/auth.fixture';

import { createBetslipUIPage } from '../../pages/desktop/BetslipUIPage';

test.describe(
  '[Desktop] Betslip UI Validation',
  () => {

    test(
      '[Desktop] Verify Betslip UI Components',
      async ({ desktopPage, desktopVersion }) => {

        test.setTimeout(120000);

        const betslipPage =
          createBetslipUIPage(desktopPage, desktopVersion);

        // Open betslip
        await betslipPage.openBetslip();

        // Validate UI
        await betslipPage.validateBetslipUI();
      }
    );
  }
);
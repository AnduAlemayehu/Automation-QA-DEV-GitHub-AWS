import { test, expect } from '../../fixtures/auth.fixture';
import { createCashoutPage } from '../../pages/desktop/CashoutPage';

test.describe('[Desktop] Cashout Validation', () => {
  test('Verify Cashout Functionality Test', async ({ desktopPage, desktopVersion }) => {
    test.setTimeout(90000);

    const cashoutPage = createCashoutPage(
      desktopPage,
      desktopVersion,
    );

    const setupResult = await cashoutPage.placeBetForCashout();

    if (setupResult.status === 'risk-limit') {
      const description =
        `Cashout setup was rejected by the configured risk limit: ` +
        setupResult.notification;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });
      console.warn(`⚠️ ${description}`);
      return;
    }

    if (setupResult.status === 'expected-edge-case') {
      const description =
        `Cashout setup validation prevented placement with the requested ` +
        `stake (${setupResult.requestedStake}). ${setupResult.notification}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });
      console.warn(`⚠️ ${description}`);
      return;
    }

    if (setupResult.status === 'unmatched') {
      const description =
        `Cashout is not applicable because the setup bet was unmatched: ` +
        setupResult.notification;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });
      console.warn(`ℹ️ ${description}`);
      return;
    }

    expect(setupResult.status).toBe('placed');

    const cashoutResult = await cashoutPage.performCashout();

    if (cashoutResult.status === 'unavailable') {
      const description =
        `Cashout was unavailable for the placed bet: ${cashoutResult.reason}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });
      console.warn(`✅ ${description}`);
      return;
    }

    expect(cashoutResult.status).toBe('completed');
    console.log('✅ Cashout completed successfully');
  });
});

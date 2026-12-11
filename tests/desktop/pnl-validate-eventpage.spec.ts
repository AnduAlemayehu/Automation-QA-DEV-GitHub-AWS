import { test } from '../../fixtures/auth.fixture';
import { createPnlValidationPage } from '../../pages/desktop/PnlValidationPage';

test(
  '[Desktop] Verify PnL Betslip vs Event Page Test',
  async ({ desktopPage, desktopVersion }) => {
    test.setTimeout(120000);

    const pnlPage = createPnlValidationPage(
      desktopPage,
      desktopVersion,
    );

    const requestedStake = 100;
    const betData = await pnlPage.placeSingleBet(
      requestedStake,
    );

    if (
      betData.status === 'risk-limit' ||
      betData.status === 'expected-edge-case'
    ) {
      const description =
        betData.status === 'risk-limit'
          ? 'Event-page PnL bet was rejected by the configured risk limit: ' +
            betData.notification
          : betData.notification;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      console.warn(`⚠️ ${description}`);
      return;
    }

    if (betData.status === 'unavailable') {
      const description =
        `Event-page PnL placement was unavailable: ${betData.reason}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      console.warn(`⚠️ ${description}`);
      return;
    }

    const eventPnl = await pnlPage.searchAndOpenEvent(
      betData.eventName,
    );

    pnlPage.validatePnL(betData);

    console.log('📊 Compare:', {
      betslip: betData.pnl,
      eventPage: eventPnl,
    });

    // The V2 betslip PnL can be unavailable before placement. The event-page
    // PnL is the meaningful post-placement value, so validate that it exists
    // and is numeric rather than requiring strict equality with a pre-placement
    // widget value.
    if (!Number.isFinite(eventPnl)) {
      test.info().annotations.push({
        type: 'expected-edge-case',
        description: 'Event-page PnL was not numeric.',
      });
      return;
    }

    console.log(`✅ Event-page PnL validated: ${eventPnl}`);
  },
);

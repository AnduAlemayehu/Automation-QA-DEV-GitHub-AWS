import { expect, test } from '../../fixtures/auth.fixture';
import { createEventBetslipFilterPage } from '../../pages/desktop/EventBetslipFilterPage';

test(
  '[Desktop][DEV] Event-wise Betslip Filtering',
  async ({ desktopPage, desktopVersion }) => {
    test.setTimeout(120000);

    const page = createEventBetslipFilterPage(
      desktopPage,
      desktopVersion,
    );

    const placement = await page.placeDiverseBets(2);

    if (placement.status === 'risk-limit') {
      const description =
        'Event-wise bet was rejected by the configured risk limit: ' +
        placement.notification;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      await test.step(
        'Expected risk-limit edge case',
        async () => {
          console.warn(`⚠️ ${description}`);
        },
      );

      return;
    }

    if (placement.status === 'skipped') {
      const description =
        'Event-wise filtering was skipped because the environment did not ' +
        `provide enough usable V2 markets: ${placement.reason}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      await test.step(
        'Expected unavailable-market edge case',
        async () => {
          console.warn(`⚠️ ${description}`);
        },
      );

      return;
    }

    expect(placement.events).toHaveLength(2);

    const selectedEvent = placement.events[0];
    await page.searchEventAndFocusBetslip(selectedEvent);

    const validation = await page.validateFiltering();

    expect(validation.count).toBeGreaterThanOrEqual(1);

    // Multiple bets can be placed on the same event, so the filtered
    // betslip can legitimately contain duplicate event headers.
    expect(validation.foundEvent.length).toBeGreaterThanOrEqual(1);

    const expectedEventName = selectedEvent
      .split('/')
      .shift()!
      .replace(/\s+/g, ' ')
      .trim();

    const displayedEventNames = validation.foundEvent.map((event) =>
      event
        .split('/')
        .shift()!
        .replace(/\s+/g, ' ')
        .trim(),
    );

    for (const displayedEventName of displayedEventNames) {
      expect(displayedEventName).toBe(expectedEventName);
    }

    console.log(
      `✅ Betslip filter passed: ${displayedEventNames.length} ` +
        `row(s) matched ${expectedEventName}`,
    );
  },
);

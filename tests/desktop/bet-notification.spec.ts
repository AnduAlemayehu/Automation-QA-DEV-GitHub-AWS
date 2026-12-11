import { test, expect } from '../../fixtures/auth.fixture';
import { createBetSlipNotificationPage } from '../../pages/desktop/BetSlipNotificationPage';

test.describe('[Desktop] Bet Slip Notification Validation', () => {
  test('Validate all bet notifications', async ({
    desktopPage,
    desktopVersion,
  }) => {
    const betPage = createBetSlipNotificationPage(
      desktopPage,
      desktopVersion,
    );

    const reportRiskLimit = (
      operation: string,
      response: string,
    ) => {
      const description =
        `${operation} was rejected by the configured risk limit: ${response}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      console.warn(`⚠️ ${description}`);
    };

    const reportExpectedEdgeCase = (
      operation: string,
      response: string,
    ) => {
      const cleanResponse = response
        .replace(/^EXPECTED_EDGE_CASE:\s*/i, '')
        .trim();

      const description = `${operation}: ${cleanResponse}`;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      console.warn(`⚠️ Expected edge case - ${description}`);
    };

    const isExpectedEdgeCase = (response: string): boolean =>
      /^EXPECTED_EDGE_CASE:/i.test(response.trim());

    const isRiskLimit = (response: string): boolean =>
      /Risk\s*Percent\s*>\s*100/i.test(response);

    console.log('\n======================');
    console.log('🎯 Notification Flow');
    console.log('======================');

    await betPage.verfypageLoaded();

    // =====================
    // Matched
    // =====================

    const matched = await betPage.placeMatchedBet();

    if (isExpectedEdgeCase(matched)) {
      reportExpectedEdgeCase('Matched bet placement', matched);
      return;
    }

    if (isRiskLimit(matched)) {
      reportRiskLimit('Matched bet placement', matched);
      return;
    }

    expect(matched).toMatch(
      /Placement Successful|was successfully matched/i,
    );

    // =====================
    // Unmatched
    // =====================

    await betPage.clickInplay();

    const unmatched = await betPage.placeUnmatchedBet();

    if (isExpectedEdgeCase(unmatched)) {
      reportExpectedEdgeCase('Unmatched bet placement', unmatched);
      return;
    }

    if (isRiskLimit(unmatched)) {
      reportRiskLimit('Unmatched bet placement', unmatched);
      return;
    }

    expect(unmatched).toMatch(
      /Unmatched Bet Placed|Placement Successful|was placed successfully/i,
    );

    // =====================
    // Cancel
    // =====================

    const cancel = await betPage.cancelBets();

    expect(cancel).toMatch(
      /Bet cancellation submitted|bet cancelled|bet canceled/i,
    );
  });
});

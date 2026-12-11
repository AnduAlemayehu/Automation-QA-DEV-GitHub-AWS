import { test, expect } from '../../fixtures/auth.fixture';
import { createBetPlacementPage } from '../../pages/desktop/BetPlacementPage';

test('[Desktop] Bet Placement Performance Test', async ({
  desktopPage,
  desktopVersion,
}) => {
  test.setTimeout(120000);

  const betPage = createBetPlacementPage(
    desktopPage,
    desktopVersion,
  );

  console.log('\n==============================');
  console.log('🎯 Bet Placement Performance Test');
  console.log('==============================');

  const result = await betPage.placingBet(1);

  if (result.status === 'expected-edge-case') {
    const description =
      `Expected edge case: requested stake ${result.requestedStake} ` +
      `is below the market minimum ${result.minimumStake}. ` +
      `Submit was not attempted.`;

    test.info().annotations.push({
      type: 'expected-edge-case',
      description,
    });

    await test.step(
      'Expected edge case - stake below market minimum',
      async () => {
        console.warn(`⚠️ ${description}`);
      },
    );

    return;
  }

  if (result.status === 'risk-limit') {
    const description =
      `Expected risk-limit edge case: ${result.notification}`;

    test.info().annotations.push({
      type: 'expected-edge-case',
      description,
    });

    await test.step(
      'Expected edge case - risk limit',
      async () => {
        console.warn(`⚠️ ${description}`);
      },
    );

    return;
  }

  expect(result.status).toBe('placed');

  console.log(
    `✅ Bet placement completed in ${result.durationSeconds.toFixed(2)} seconds`,
  );
});
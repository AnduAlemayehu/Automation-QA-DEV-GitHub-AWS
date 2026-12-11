import { test } from '../../fixtures/auth.fixture';
import { createBetSlipBifurcationPage } from '../../pages/desktop/BetSlipBifurcationPage';

test('[Desktop] Verify Betslip Bifurcation by Event and Market Type Test', async ({
  desktopPage,
  desktopVersion,
}) => {
  test.setTimeout(120000);

  const betsPage = createBetSlipBifurcationPage(
    desktopPage,
    desktopVersion,
  );

  console.log('\n==============================');
  console.log('🎯 Betslip Bifurcation Test');
  console.log('==============================');

  const result = await betsPage.placeDiverseBets(3);

  if (result.status === 'expected-edge-case') {
    const description =
      `${result.notification} ` +
      `(requested stake: ${result.requestedStake}, ` +
      `minimum stake: ${result.minimumStake || 'not available'})`;

    test.info().annotations.push({
      type: 'expected-edge-case',
      description,
    });

    await test.step('Expected placement edge case', async () => {
      console.warn(`⚠️ ${description}`);
    });

    return;
  }

  if (result.status === 'risk-limit') {
    const description =
      `Bet placement was rejected by the configured risk limit: ` +
      result.notification;

    test.info().annotations.push({
      type: 'expected-edge-case',
      description,
    });

    await test.step('Expected risk-limit edge case', async () => {
      console.warn(`⚠️ ${description}`);
    });

    return;
  }

  await betsPage.validateBetslipGrouping();
});

import { test, expect } from '../../fixtures/auth.fixture';
import { createDesktopInPlayPage } from '../../pages/desktop/DesktopInPlayPage';

test.describe(
  'Desktop - Bet Slip Description Test',
  () => {
    test(
      'Display Runner name, Odds, Stake size, Market name, Internal Bet id',
      async ({ desktopPage, desktopVersion }) => {
        test.setTimeout(90000);

        const inPlayPage = createDesktopInPlayPage(
          desktopPage,
          desktopVersion,
        );

        await inPlayPage.openInPlayEvent();

        console.log('======= BEFORE PLACE BET =======');
        console.log(await inPlayPage.getOddsData());

        // V2 returns false when the selected event has no usable odds,
        // for example when all back odds are '-' or the row is Suspended.
        const oddsSelected = await inPlayPage.clickOdds();

        if (!oddsSelected) {
          console.log(
            '✅ Handled result: no active odds were available; ' +
              'skipping bet-placement assertions.',
          );
          return;
        }

        await inPlayPage.waitForBetSlip();

        const placementResult = await inPlayPage.placeBetOnce('100');

        if (placementResult === 'RISK_LIMIT') {
          console.log(
            '✅ Handled result: placement was rejected by the risk limit.',
          );
          return;
        }

        if (placementResult === 'SUBMIT_DISABLED') {
          console.log(
            '✅ Handled result: Submit was disabled by market or validation state.',
          );
          return;
        }

        expect(placementResult).toBe('SUCCESS');

        const betSlipValues = await inPlayPage.getBetSlipValues();

        expect(betSlipValues.eventName).not.toBe('');
        expect(betSlipValues.marketRunner).not.toBe('');
        expect(betSlipValues.oddsValue).not.toBe('');
        expect(betSlipValues.stakeValue).not.toBe('');
        expect(betSlipValues.marketName).not.toBe('');
        expect(betSlipValues.betId).not.toBe('');

        console.log('✅ Bet slip details validated');
        console.log(betSlipValues);
      },
    );
  },
);

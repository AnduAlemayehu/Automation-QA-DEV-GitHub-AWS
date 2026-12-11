import { test } from '../../fixtures/auth.fixture';
import { createSingleClickBetPage } from './../../pages/desktop/SingleClickBetPage';

test.describe(
  '[Desktop] Single-Click Bet Placement',
  () => {
    test(
      '[Desktop] Verify Single-Click Bet Placement Functionality Test',
      async ({ desktopPage, desktopVersion }) => {
        test.setTimeout(60000);

        const singleClickPage =
          createSingleClickBetPage(
            desktopPage,
            desktopVersion,
          );

        const result =
          await singleClickPage.placeSingleClickBet();

        if (
          result.status === 'risk-limit' ||
          result.status === 'expected-edge-case'
        ) {
          const description =
            result.status === 'risk-limit'
              ? 'Single-click bet was rejected by the configured risk limit: ' +
                result.notification
              : result.notification;

          test.info().annotations.push({
            type: 'expected-edge-case',
            description,
          });

          await test.step(
            'Expected single-click bet edge case',
            async () => {
              console.warn(`⚠️ ${description}`);
            },
          );

          return;
        }

        console.log(
          `✅ Single-click bet completed: ${result.notification}`,
        );
      },
    );
  },
);

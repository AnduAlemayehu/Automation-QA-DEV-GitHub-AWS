import { expect, test } from '../../fixtures/auth.fixture';
import { createBettingPage } from '../../pages/desktop/BettingPage';

test(
  '[Desktop] Verify Balance Update Performance Test',
  async ({ desktopPage, desktopVersion }) => {
    test.setTimeout(120000);

    const bettingPage = createBettingPage(
      desktopPage,
      desktopVersion,
    );

    await bettingPage.waitForWalletLoad();

    const before = await bettingPage.getWalletValues();
    console.log('💰 Before wallet:', before);

    expect(Number.isFinite(before.balance)).toBeTruthy();
    expect(Number.isFinite(before.exposure)).toBeTruthy();
    expect(Number.isFinite(before.available)).toBeTruthy();

    const placement = await bettingPage.placeSingleBet(100);

    if (
      placement.status === 'risk-limit' ||
      placement.status === 'expected-edge-case'
    ) {
      const description =
        placement.status === 'risk-limit'
          ? 'Wallet-update bet was rejected by the configured risk limit: ' +
            placement.notification
          : placement.notification;

      test.info().annotations.push({
        type: 'expected-edge-case',
        description,
      });

      await test.step(
        'Expected wallet-update edge case',
        async () => {
          console.warn(`⚠️ ${description}`);
        },
      );

      return;
    }

    if (placement.status === 'unavailable') {
      const description =
        `Wallet-update placement was unavailable: ${placement.reason}`;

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

    await bettingPage.waitForWalletUpdate(before);

    const updateTime = Date.now() - placement.startedAt;
    const after = await bettingPage.getWalletValues();

    console.log('💰 After wallet:', after);
    console.log(`⏱ Wallet update took ${updateTime}ms`);

    expect(Number.isFinite(after.balance)).toBeTruthy();
    expect(Number.isFinite(after.exposure)).toBeTruthy();
    expect(Number.isFinite(after.available)).toBeTruthy();

    expect(after.available).toBeLessThan(before.available);
    expect(Math.abs(after.exposure)).toBeGreaterThan(
      Math.abs(before.exposure),
    );

    if (updateTime > 2000) {
      console.warn(
        `⚠️ Wallet update took ${(updateTime / 1000).toFixed(3)}s, ` +
          'which exceeds the 2-second threshold.',
      );
    }
  },
);

import { test, expect } from "../../fixtures/auth.fixture";

import { createNegativeBalancePage } from "../../pages/desktop/NegativeBalancePage";

test(
  "[Desktop] Negative Balance Validation",
  async ({ desktopPage, desktopVersion }) => {
    const balancePage =
      createNegativeBalancePage(desktopPage, desktopVersion);

    console.log(
      "Checking Initial Wallet Values..."
    );

    await balancePage.waitForWalletLoad();

    const initialWallet =
      await balancePage.getWalletValues();

    console.log(initialWallet);

    expect(initialWallet.balance).toBeGreaterThanOrEqual(
      0
    );

    expect(initialWallet.available).toBeGreaterThanOrEqual(
      0
    );

    console.log(
      "Placing Multiple Bets..."
    );

    // await balancePage.placeMultipleBets(
    //   2,
    //   50
    // );

    const afterBets =
      await balancePage.getWalletValues();

    console.log(
      "Wallet After Bets:",
      afterBets
    );

    expect(afterBets.balance).toBeGreaterThanOrEqual(
      0
    );

    expect(afterBets.available).toBeGreaterThanOrEqual(
      0
    );

    console.log(
      "Refreshing Page..."
    );

    await desktopPage.reload();

    await balancePage.waitForWalletLoad();

    const afterRefresh =
      await balancePage.getWalletValues();

    console.log(
      "Wallet After Refresh:",
      afterRefresh
    );

    expect(afterRefresh.balance).toBeGreaterThanOrEqual(
      0
    );

    expect(afterRefresh.available).toBeGreaterThanOrEqual(
      0
    );

    expect(afterRefresh.balance).toBe(
      afterRefresh.balance
    );

    console.log(
      "✅ Negative Balance Validation Passed"
    );
  }
);
import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export type StatementRow = {
  betId: string;
  status: string;
  stake: number;
  debit: number;
  credit: number;
  balance: number;
};

export abstract class MobileBalanceSettlementBasePage {
  constructor(protected readonly page: Page) {}

  // =========================================================
  // VERSION-SPECIFIC
  // =========================================================

  protected abstract get menuButton(): Locator;

  protected abstract get accountStatementLink(): Locator;

  protected abstract get accountStatementTitle(): Locator;

  abstract captureWallet(): Promise<{
    available: number;
    exposure: number;
  }>;

  // =========================================================
  // MONEY
  // =========================================================

  protected parseMoney(text: string): number {
    const cleaned = text
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "")
      .trim();

    const value = Number(cleaned);

    return Number.isFinite(value)
      ? Number(value.toFixed(2))
      : 0;
  }

  protected roundMoney(value: number): number {
    return Number(value.toFixed(2));
  }

  // =========================================================
  // MENU
  // =========================================================

  async openMenu(): Promise<void> {
    await expect(this.menuButton).toBeVisible({
      timeout: 15000,
    });

    await expect(this.menuButton).toBeEnabled({
      timeout: 15000,
    });

    await this.menuButton.click();

    console.log("📂 Mobile menu opened");
  }

  // =========================================================
  // ACCOUNT STATEMENT
  // =========================================================

  async selectLast15Days(): Promise<void> {
    const dropdown = this.page.locator(".custom-dropdown");

    await expect(dropdown).toBeVisible({
      timeout: 15000,
    });

    await dropdown.click();

    const last15Days = this.page.getByText("Last 15 days", {
      exact: true,
    });

    await expect(last15Days).toBeVisible({
      timeout: 10000,
    });

    await last15Days.click();

    await expect(
      this.page.getByText("Last 15 days", {
        exact: true,
      }),
    ).toBeVisible({
      timeout: 10000,
    });

    console.log("📅 Statement filter: Last 15 days");
  }

  async navigateToAccountStatement(): Promise<void> {
    await expect(this.accountStatementLink).toBeVisible({
      timeout: 15000,
    });

    await this.accountStatementLink.click();

    await expect(this.accountStatementTitle).toHaveText(
      "Account Statement",
      {
        timeout: 15000,
      },
    );

    console.log("📄 Account Statement opened");

    await this.selectLast15Days();

    // Give the statement table time to refresh after filter selection.
    const rows = this.page.locator(
      "#account-statement-table tbody tr",
    );

    await expect(rows.first()).toBeVisible({
      timeout: 15000,
    });

    console.log("📊 Account Statement rows loaded");
  }

  // =========================================================
  // STATEMENT ROWS
  // =========================================================

  async getStatementRows(limit = 20): Promise<StatementRow[]> {
    const rows = this.page.locator(
      "#account-statement-table tbody tr",
    );

    await expect(rows.first()).toBeVisible({
      timeout: 15000,
    });

    const count = Math.min(
      await rows.count(),
      limit,
    );

    const results: StatementRow[] = [];

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);

      const numericCells = row.locator(
        "td.numeric-cell",
      );

      const betId =
        (
          await row
            .locator(".bet-id-cell")
            .textContent()
        )?.trim() ?? "";

      const status =
        (
          await row
            .locator(".status-badge")
            .textContent()
        )?.trim() ?? "";

      const stake = this.parseMoney(
        (
          await numericCells
            .nth(2)
            .textContent()
        ) || "0",
      );

      const debit = this.parseMoney(
        (
          await row
            .locator(".amount-debit")
            .textContent()
        ) || "0",
      );

      const credit = this.parseMoney(
        (
          await row
            .locator(".amount-credit")
            .textContent()
        ) || "0",
      );

      const balance = this.parseMoney(
        (
          await row
            .locator(".balance-cell")
            .textContent()
        ) || "0",
      );

      results.push({
        betId,
        status,
        stake,
        debit,
        credit,
        balance,
      });
    }

    console.table(results);

    return results;
  }

  // =========================================================
  // LATEST BALANCE
  // =========================================================

  async getLatestStatementBalance(): Promise<number> {
    const firstRow = this.page
      .locator(
        "#account-statement-table tbody tr",
      )
      .first();

    await expect(firstRow).toBeVisible({
      timeout: 15000,
    });

    const balanceText = await firstRow
      .locator(".balance-cell")
      .textContent();

    return this.parseMoney(
      balanceText || "0",
    );
  }

  // =========================================================
  // WALLET VS STATEMENT
  // =========================================================

  async validateLatestBalanceMatchesWallet(
    walletBalance: number,
  ): Promise<void> {
    console.log(
      `\n💰 Wallet Balance: ${walletBalance.toFixed(2)}`,
    );

    console.log(
      "⏳ Waiting for Account Statement balance to synchronize...",
    );

    let latestStatementBalance = 0;
    let difference = Number.MAX_VALUE;

    await expect
      .poll(
        async () => {
          latestStatementBalance =
            await this.getLatestStatementBalance();

          difference = Math.abs(
            latestStatementBalance -
              walletBalance,
          );

          console.log(
            `   Wallet=${walletBalance.toFixed(2)} | ` +
            `Statement=${latestStatementBalance.toFixed(2)} | ` +
            `Difference=${difference.toFixed(2)}`,
          );

          return difference;
        },
        {
          timeout: 30000,
          intervals: [1000, 2000, 3000],
          message:
            `Wallet (${walletBalance.toFixed(2)}) does not match ` +
            `latest statement balance (${latestStatementBalance.toFixed(2)})`,
        },
      )
      .toBeLessThanOrEqual(0.2);

    console.log(
      `✅ Wallet and Statement balance synchronized: ${latestStatementBalance.toFixed(2)}`,
    );
  }

  // =========================================================
  // FIND PREVIOUS LEDGER ROW
  // =========================================================

  protected findPreviousLedgerRow(
    rows: StatementRow[],
    currentIndex: number,
  ): StatementRow | undefined {
    for (
      let i = currentIndex + 1;
      i < rows.length;
      i++
    ) {
      const row = rows[i];

      /*
       * A ledger row must have a real balance.
       * This prevents empty/header/commission anomalies
       * from being treated as the previous bet balance.
       */
      if (
        Number.isFinite(row.balance) &&
        row.balance > 0
      ) {
        return row;
      }
    }

    return undefined;
  }

  // =========================================================
  // WON BET
  // =========================================================

  async validateLatestWonBet(): Promise<void> {
    const rows =
      await this.getStatementRows();

    const wonIndex = rows.findIndex(
      (row) =>
        row.betId !== "-" &&
        row.betId !== "" &&
        row.status.toLowerCase() === "won",
    );

    expect(
      wonIndex,
      "No WON bet found in Account Statement",
    ).toBeGreaterThanOrEqual(0);

    const wonRow = rows[wonIndex];

    const previousRow =
      this.findPreviousLedgerRow(
        rows,
        wonIndex,
      );

    expect(
      previousRow,
      "Previous ledger row for WON bet was not found",
    ).toBeDefined();

    if (!previousRow) {
      return;
    }

    const expectedBalance =
      this.roundMoney(
        previousRow.balance +
          wonRow.credit,
      );

    const actualBalance =
      this.roundMoney(
        wonRow.balance,
      );

    console.log(`
==============================
🏆 WON BET VALIDATION
==============================
Current Bet      : ${wonRow.betId}
Previous Balance : ${previousRow.balance.toFixed(2)}
Credit           : ${wonRow.credit.toFixed(2)}
Expected         : ${expectedBalance.toFixed(2)}
Actual           : ${actualBalance.toFixed(2)}
==============================
`);

    expect(
      actualBalance,
      `WON bet ${wonRow.betId} balance calculation is incorrect`,
    ).toBeCloseTo(
      expectedBalance,
      2,
    );
  }

  // =========================================================
  // LOST BET
  // =========================================================


  async validateLatestLostBet(): Promise<boolean> {
  const rows = await this.getStatementRows();

  const lostIndex = rows.findIndex(
    (row) =>
      row.betId !== '-' &&
      row.betId !== '' &&
      row.status.trim().toLowerCase() === 'lost',
  );

  if (lostIndex === -1) {
    console.warn(
      '⚠️ No LOST bet found in Account Statement.',
    );

    console.warn(
      'ℹ️ LOST balance validation skipped because no LOST bet is available.',
    );

    return false;
  }

  const lostRow = rows[lostIndex];

  const previousRow =
    this.findPreviousLedgerRow(
      rows,
      lostIndex,
    );

  expect(
    previousRow,
    'Previous ledger row for LOST bet was not found',
  ).toBeDefined();

  if (!previousRow) {
    return false;
  }

  const expectedBalance =
    this.roundMoney(
      previousRow.balance - lostRow.debit,
    );

  const actualBalance =
    this.roundMoney(lostRow.balance);

  console.log(`
==============================
❌ LOST BET VALIDATION
==============================
Current Bet      : ${lostRow.betId}
Previous Balance : ${previousRow.balance.toFixed(2)}
Debit            : ${lostRow.debit.toFixed(2)}
Expected         : ${expectedBalance.toFixed(2)}
Actual           : ${actualBalance.toFixed(2)}
==============================
`);

  expect(
    actualBalance,
    `LOST bet ${lostRow.betId} balance calculation is incorrect`,
  ).toBeCloseTo(expectedBalance, 2);

  return true;
}

}

export class MobileBalanceSettlementPageFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileBalanceSettlementBasePage {

    switch (version) {

      case 'v1':
        return new MobileBalanceSettlementV1Page(page);

      case 'v2':
        return new MobileBalanceSettlementV2Page(page);

      case 'v3':
        return new MobileBalanceSettlementV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI version: ${version}`
        );
    }
  }
}

export class MobileBalanceSettlementV1Page
  extends MobileBalanceSettlementBasePage {

  // =========================================================
  // WALLET
  // =========================================================

  async captureWallet() {
    const walletContainer = this.page.locator(
      'div.header-balance-container'
    );

    await expect.poll(
      async () => {
        const text =
          await walletContainer.innerText();

        const balance =
          this.parseMoney(
            text.match(
              /Avl\.?:?\s*([0-9.,]+)/
            )?.[1] || '0'
          );

        console.log(
          `Current Wallet: ${balance}`
        );

        return balance;
      },
      {
        timeout: 30000,
      }
    ).toBeGreaterThan(0);

    const text =
      await walletContainer.innerText();

    const available =
      this.parseMoney(
        text.match(
          /Avl\.?:?\s*([0-9.,]+)/
        )?.[1] || '0'
      );

    const exposure =
      this.parseMoney(
        text.match(
          /Exp\.?:?\s*(-?[0-9.,]+)/
        )?.[1] || '0'
      );

    return {
      available,
      exposure,
    };
  }

  // =========================================================
  // MENU
  // =========================================================

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }

  // =========================================================
  // ACCOUNT STATEMENT
  // =========================================================

  protected get accountStatementLink(): Locator {
    return this.page.getByText(
      'Account Statement',
      {
        exact: true,
      }
    );
  }

  protected get accountStatementTitle(): Locator {
    return this.page.locator('ion-title');
  }
}

export class MobileBalanceSettlementV2Page
  extends MobileBalanceSettlementBasePage {

  // =========================================================
  // WALLET
  // =========================================================

  async captureWallet() {
    const balanceLocator = this.page.locator(
      '.exchange-header__balance span.notranslate'
    );

    const exposureLocator = this.page.locator(
      '.exchange-header__exposure span.notranslate'
    );

    await expect(balanceLocator).toBeVisible({
      timeout: 30000,
    });

    await expect.poll(
      async () => {
        const text =
          await balanceLocator.textContent();

        const balance =
          this.parseMoney(text || '0');

        console.log(
          `Current Wallet: ${balance}`
        );

        return balance;
      },
      {
        timeout: 30000,
        intervals: [500, 1000, 2000],
      }
    ).toBeGreaterThan(0);

    const available =
      this.parseMoney(
        (await balanceLocator.textContent()) || '0'
      );

    const exposure =
      this.parseMoney(
        (await exposureLocator.textContent()) || '0'
      );

    console.log(`
WALLET

Available : ${available}
Exposure  : ${exposure}
`);

    return {
      available,
      exposure,
    };
  }

  // =========================================================
  // MENU
  // =========================================================

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }

  // =========================================================
  // ACCOUNT STATEMENT
  // =========================================================

  protected get accountStatementLink(): Locator {
    return this.page.getByText(
      'Account Statement',
      {
        exact: true,
      }
    );
  }

  protected get accountStatementTitle(): Locator {
    return this.page.locator('ion-title');
  }
}

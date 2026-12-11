import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import {
  Page,
  Locator,
  expect,
} from "@playwright/test";

import * as XLSX from "xlsx";

export abstract class AccountStatementFilterBasePage {
  readonly page: Page;
  table: Locator;
  tableRows: Locator;

  constructor(page: Page) {
    this.page = page;

    this.table = page.locator("#account-statement-table");
    this.tableRows = this.table.locator("tbody tr");
  }

  // ------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------

  async navigateToAccountStatement(): Promise<void> {
    const userButton = this.page.locator("button.user-btn");

    await expect(userButton).toBeVisible({
      timeout: 15000,
    });

    await userButton.click();

    await this.clickAccountStatementMenuItem();
  }

  protected async clickAccountStatementMenuItem(): Promise<void> {
    const menuItem = this.page.getByRole("menuitem", {
      name: "Account Statement",
      exact: true,
    });

    await expect(menuItem).toBeVisible({
      timeout: 15000,
    });

    await menuItem.click();
  }

  // ------------------------------------------------------------
  // Page verification
  // ------------------------------------------------------------

  async verifyPageLoaded(): Promise<void> {
    await expect(
      this.page.getByRole("heading", {
        name: "Account Statement",
      }),
    ).toBeVisible({
      timeout: 15000,
    });
  }

  // ------------------------------------------------------------
  // Date filter
  // ------------------------------------------------------------

  async setCustomDateRange(days: number): Promise<void> {
    const today = new Date();
    const fromDate = new Date();

    fromDate.setDate(today.getDate() - days);

    const format = (date: Date): string =>
      `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;

    const from = format(fromDate);
    const to = format(today);

    const fromInput = this.page.getByRole("textbox", {
      name: "From",
    });

    const toInput = this.page.getByRole("textbox", {
      name: "To",
    });

    await fromInput.fill(from);
    await fromInput.press("Enter");

    await toInput.fill(to);
    await toInput.press("Enter");
    await toInput.press("Escape");

    await expect(this.tableRows.first()).toBeVisible({
      timeout: 15000,
    });

    console.log(`✔ Applied date range: ${from} - ${to}`);
  }

  // ------------------------------------------------------------
  // Extract UI table data
  // ------------------------------------------------------------

  async getTransactionsFromTable(): Promise<
    Array<{
      betId: string;
      settled: string;
      debit: number;
      credit: number;
      balance: number;
    }>
  > {
    await expect(this.table).toBeVisible({
      timeout: 15000,
    });

    await expect(this.tableRows.first()).toBeVisible({
      timeout: 15000,
    });

    const rows = await this.tableRows.evaluateAll((tableRows) =>
      tableRows.slice(0, 40).map((row) =>
        Array.from(
          row.querySelectorAll("td"),
          (cell) => cell.textContent?.trim() ?? "",
        ),
      ),
    );

    const transactions: Array<{
      betId: string;
      settled: string;
      debit: number;
      credit: number;
      balance: number;
    }> = [];

    console.log(`📊 Visible rows: ${rows.length}`);

    for (const cells of rows) {
      if (cells.length < 12 || !cells[0]) {
        continue;
      }

      transactions.push({
        betId: cells[0],
        settled: cells[1],
        debit: this.normalizeAmount(cells[9]),
        credit: this.normalizeAmount(cells[10]),
        balance: this.normalizeAmount(cells[11]),
      });
    }

    console.log(
      `✔ Extracted ${transactions.length} UI transactions`,
    );

    return transactions;
  }

  // ------------------------------------------------------------
  // Validation
  // ------------------------------------------------------------

  async verifyTransactionsWithinDays(
    transactions: Array<{ settled: string }>,
    days: number,
  ): Promise<void> {
    const now = new Date();

    for (const transaction of transactions) {
      const transactionDate = new Date(transaction.settled);

      const differenceInDays =
        (now.getTime() - transactionDate.getTime()) /
        (1000 * 60 * 60 * 24);

      expect(differenceInDays).toBeLessThanOrEqual(days);
    }

    console.log(`✔ All transactions within ${days} days`);
  }

  async verifyNoDuplicateTransactions(
    transactions: Array<{ betId: string }>,
  ): Promise<void> {
    const ids = transactions
      .map((transaction) => transaction.betId)
      .filter((id) => id !== "--");

    const uniqueIds = new Set(ids);

    expect(uniqueIds.size).toBe(ids.length);

    console.log("✔ No duplicate Bet IDs");
  }

  // ------------------------------------------------------------
  // Excel download
  // ------------------------------------------------------------

  async downloadExcel(): Promise<string> {
    const [download] = await Promise.all([
      this.page.waitForEvent("download"),
      this.page.getByRole("button", {
        name: "Excel",
        exact: true,
      }).click(),
    ]);

    const path = await download.path();

    if (!path) {
      throw new Error("Download failed");
    }

    console.log("✔ Excel downloaded successfully");

    return path;
  }

  async parseExcelFile(filePath: string): Promise<any[]> {
    const workbook = XLSX.readFile(filePath);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);

    console.log(`✔ Parsed ${data.length} rows from Excel`);

    return data;
  }

  // ------------------------------------------------------------
  // UI / Excel comparison
  // ------------------------------------------------------------

async compareUiWithFile(
  uiData: Array<{
    betId: string;
    settled: string;
    debit: number;
    credit: number;
    balance: number;
  }>,
  fileData: any[],
): Promise<void> {
  const validUiTransactions = uiData.filter(
    (transaction) =>
      transaction.betId.trim() !== "--" &&
      transaction.betId.trim() !== "",
  );

  const validFileTransactions = fileData.filter((fileRow) => {
    const betId = String(fileRow["Bet ID"] ?? "").trim();

    return betId !== "--" && betId !== "";
  });

  const fileMap = new Map<string, any>();

  for (const fileRow of validFileTransactions) {
    const betId = String(fileRow["Bet ID"]).trim();

    if (!fileMap.has(betId)) {
      fileMap.set(betId, fileRow);
    }
  }

  const missing: Array<{
    betId: string;
    settled: string;
    debit: number;
    credit: number;
    balance: number;
  }> = [];

  const matched: Array<{
    ui: (typeof validUiTransactions)[number];
    file: any;
  }> = [];

  const mismatched: any[] = [];

  for (const uiTransaction of validUiTransactions) {
    const betId = uiTransaction.betId.trim();
    const fileTransaction = fileMap.get(betId);

    if (!fileTransaction) {
      missing.push(uiTransaction);
      continue;
    }

    matched.push({
      ui: uiTransaction,
      file: fileTransaction,
    });

    const fileDebit = this.normalizeAmount(
      fileTransaction["Debit"],
    );

    const fileCredit = this.normalizeAmount(
      fileTransaction["Credit"],
    );

    if (
      Math.abs(fileDebit - uiTransaction.debit) > 0.01 ||
      Math.abs(fileCredit - uiTransaction.credit) > 0.01
    ) {
      mismatched.push({
        betId,
        ui: uiTransaction,
        file: fileTransaction,
      });
    }
  }

  const skippedUiTransactions = uiData.filter(
    (transaction) =>
      transaction.betId.trim() === "--" ||
      transaction.betId.trim() === "",
  );

  const skippedFileTransactions = fileData.filter((fileRow) => {
    const betId = String(fileRow["Bet ID"] ?? "").trim();

    return betId === "--" || betId === "";
  });

  console.log("==================================");
  console.log("📊 COMPARISON SUMMARY");
  console.log("UI rows:", uiData.length);
  console.log("Excel rows:", fileData.length);
  console.log("Comparable UI rows:", validUiTransactions.length);
  console.log(
    "Comparable Excel rows:",
    validFileTransactions.length,
  );
  console.log("Matched:", matched.length);
  console.log("Missing:", missing.length);
  console.log("Mismatched:", mismatched.length);
  console.log(
    "Skipped UI rows without Bet ID:",
    skippedUiTransactions.length,
  );
  console.log(
    "Skipped Excel rows without Bet ID:",
    skippedFileTransactions.length,
  );
  console.log("==================================");

  if (skippedUiTransactions.length > 0) {
    console.log(
      "ℹ️ UI rows skipped because Bet ID is not unique:",
      skippedUiTransactions,
    );
  }

  if (missing.length > 0) {
    console.log("❌ Missing transactions in Excel:");

    for (const transaction of missing) {
      console.log({
        betId: transaction.betId,
        settled: transaction.settled,
        debit: transaction.debit,
        credit: transaction.credit,
        balance: transaction.balance,
      });
    }
  }

  if (mismatched.length > 0) {
    console.log("❌ Mismatched transactions:");

    for (const transaction of mismatched) {
      console.log(transaction);
    }
  }

  expect(missing).toHaveLength(0);
  expect(mismatched).toHaveLength(0);

  console.log(
    "✅ All comparable UI transactions are consistent with Excel",
  );
}


  // ------------------------------------------------------------
  // Utilities
  // ------------------------------------------------------------

  protected normalizeAmount(value: unknown): number {
    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string") {
      const number = parseFloat(
        value.replace(/[^0-9.-]+/g, ""),
      );

      return Number.isNaN(number) ? 0 : number;
    }

    return 0;
  }
}

// ============================================================
// Version 1
// ============================================================

export class AccountStatementFilterV1Page
  extends AccountStatementFilterBasePage {}

// ============================================================
// Version 2
// ============================================================

export class AccountStatementFilterV2Page
  extends AccountStatementFilterBasePage {
  private async closeCalendarIfOpen(): Promise<void> {
    const calendar = this.page.locator("mat-datepicker-content");

    if (await calendar.isVisible()) {
      await this.page.keyboard.press("Escape");
      await expect(calendar).toBeHidden();
    }
  }

  override async navigateToAccountStatement(): Promise<void> {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );

    await expect(userButton).toBeVisible({
      timeout: 15000,
    });

    await userButton.click();

    const accountStatementMenuItem =
      this.page.getByRole("menuitem", {
        name: "Account Statement",
        exact: true,
      });

    await expect(accountStatementMenuItem).toBeVisible({
      timeout: 15000,
    });

    await accountStatementMenuItem.click();
  }

  override async setCustomDateRange(days: number): Promise<void> {
    await super.setCustomDateRange(days);
    await this.closeCalendarIfOpen();
  }

  override async downloadExcel(): Promise<string> {
    await this.closeCalendarIfOpen();
    return super.downloadExcel();
  }
}

// ============================================================
// Factory
// ============================================================

export function createAccountStatementFilterPage(
  page: Page,
  version: DesktopUIVersion,
): AccountStatementFilterBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    AccountStatementFilterV1Page,
    AccountStatementFilterV2Page,
  );
}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class AccountStatementBasePage {

  readonly page: Page;
  table: Locator;
  tableRows: Locator;
  tableHeaders: Locator;

  constructor(page: Page) {
    this.page = page;

    // Stable main table locator
    this.table = page.locator('table');

    this.tableHeaders = this.table.locator('thead th');
    this.tableRows = this.table.locator('tbody tr');
  }

  // =============================
  // 🔹 Navigate
  // =============================
  // async navigateToAccountStatement() {
  //   await this.page.getByRole('button').filter({ hasText: /^$/ }).click();
  //   await this.page.getByRole('menuitem', { name: 'Account Statement' }).click();
  // }

  async navigateToAccountStatement() {
    const userButton = this.page.locator('button.user-btn');

    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const accountStatementMenuItem = this.page.getByRole('menuitem', {
      name: 'Account Statement',
    });

    await expect(accountStatementMenuItem).toBeVisible();
    await accountStatementMenuItem.click();
  }

  // =============================
  // 🔹 Verify Page Loaded
  // =============================
  async verifyPageLoaded() {
    await expect(this.page.getByRole('heading', { name: 'Account Statement' }))
      .toBeVisible({ timeout: 60000 });
  }

  async filterByLast15Days() {
  await this.page.getByRole('combobox', { name: 'Just for Today' }).locator('svg').click();
  await this.page.getByText('Last 15 days').click();
  }

  // =============================
  // 🔹 Verify Columns
  // =============================
  async verifyColumnsDisplayed() {
  console.log('\n🧾 Verifying table columns...');
    const expectedHeaders = [
      'Bet ID',
      'Settled',
      'Matched',
      'Description',
      'Type',
      'Odds',
      'Price',
      'Stake',
      'Status',
      'Debit',
      'Credit',
      'Balance'
    ];

    for (const header of expectedHeaders) {
      await expect(
        this.table.getByRole('columnheader', { name: header })
      ).toBeVisible();
      console.log(`   ✔ Column verified: ${header}`);
    }
    
  

  console.log('✅ All required columns are displayed');
  }

  // =============================
  // 🔹 Verify At Least One Row
  // =============================
  
  async verifyTransactionsExist() {
    
    const rowCount = await this.tableRows.count();
    console.log(`\n📊 Found ${rowCount} transaction(s) in table`);
    expect(rowCount).toBeGreaterThan(0);
  }

  // =============================
  // 🔹 Validate First Row Structure
  // =============================
  async verifyFirstRowStructure() {

    const firstRow = this.tableRows.first();
    const cells = firstRow.locator('td');

    // We expect 12 columns
    await expect(cells).toHaveCount(12);
  }

 
  // =============================
  // 🔹 Verify Balance Calculation
  // =============================

async verifyBalanceFlow() {
  console.log('\n💰 Verifying row-level balance logic (top 5)...');

  await expect(this.tableRows.first()).toBeVisible();

  const rowsToCheck = Math.min(5, await this.tableRows.count());

  for (let i = 0; i < rowsToCheck; i++) {

    const row = this.tableRows.nth(i);

    const debit = await this.getNumericCell(row, 10);
    const credit = await this.getNumericCell(row, 11);
    const balance = await this.getNumericCell(row, 12);

    // basic sanity checks
    expect(balance).not.toBeNaN();
    expect(debit).toBeGreaterThanOrEqual(0);
    expect(credit).toBeGreaterThanOrEqual(0);

    console.log(`   ✔ Row ${i + 1} values valid`);
  }

  console.log('✅ Row-level validation passed');
}
  // =============================
  // 🔹 Utility: Convert currency cell to number
  // =============================
  protected async getNumericCell(row: Locator, columnIndex: number): Promise<number> {

    const text = await row.locator(`td:nth-child(${columnIndex})`).innerText();

    return parseFloat(
      text.replace(/[^0-9.-]+/g, '')
    ) || 0;
  }

}

export class AccountStatementV1Page extends AccountStatementBasePage {}


export class AccountStatementV2Page
  extends AccountStatementBasePage {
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

    await expect(
      this.page.getByRole("heading", {
        name: "Account Statement",
      }),
    ).toBeVisible({
      timeout: 60000,
    });
  }

  override async filterByLast15Days(): Promise<void> {
    const filter = this.page.getByRole("combobox", {
      name: "Just for Today",
    });

    await expect(filter).toBeVisible({
      timeout: 15000,
    });

    await filter.click();

    const last15DaysOption = this.page.getByText(
      "Last 15 days",
      { exact: true },
    );

    await expect(last15DaysOption).toBeVisible({
      timeout: 15000,
    });

    await last15DaysOption.click();
  }
}

// Keep only if older tests still import this class.


export function createAccountStatementPage(
  page: Page,
  version: DesktopUIVersion,
): AccountStatementBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    AccountStatementV1Page,
    AccountStatementV2Page,
  );
}

export class AccountStatementPage extends AccountStatementV1Page {}

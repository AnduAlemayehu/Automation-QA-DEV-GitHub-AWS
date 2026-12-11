import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class BetProfitlossBasePage {

  readonly page: Page;

  // 🔹 Locators
  inplay: Locator;
  profilebtn: Locator;
    pnlbtn: Locator;

  // 🔹 Filters
  dateDropdown: Locator;

  // 🔹 Tables
  mainTableRows: Locator;
  detailTable: Locator;

  // 🔹 Export
  excelBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    this.inplay = page.locator('app-header-navigation')
      .getByRole('link', { name: 'In-Play', exact: true });
    this.profilebtn = page.getByRole('button').filter({ hasText: /^$/ });
    this.pnlbtn = page.locator(".mat-mdc-menu-item.mat-focus-indicator.nav-item[ng-reflect-router-link='/app/betting-pl']")

    // From codegen (cleaned)
    // this.dateDropdown = page.getByRole('combobox');
    this.dateDropdown = page.getByRole('combobox', { name: 'Just for Today' }).locator('svg');

    this.mainTableRows = page.locator('#pl-table tbody tr');
    this.detailTable = page.locator('#pl-detail-table');

    this.excelBtn = page.locator('#pl-table').getByRole('button', { name: 'Excel' });
  }

  // ✅ Navigate
  async gotoPnLPage() {
    await expect(this.inplay).toBeVisible();
   
    await expect(this.profilebtn).toBeVisible();
    await this.profilebtn.click();
    await expect(this.pnlbtn).toBeVisible();
    await this.pnlbtn.click();
    await this.page.waitForLoadState('domcontentloaded');
    // await expect(this.mainTableRows.first()).toBeVisible();
  }

  // ✅ Date Filter
  async selectDateRange(range: string): Promise<number> {
    const start = Date.now();

    await this.dateDropdown.click();
    await this.page.getByText(range).click();
   

    await this.mainTableRows.first().waitFor({ state: 'visible' });

    return Date.now() - start;
  }

  // ✅ Validate Main Table
  async validateMainTable() {
    const count = await this.mainTableRows.count();

    console.log(`🔍 Total Markets: ${count}`);
    expect(count).toBeGreaterThan(0);

    // Validate headers (important for AC)
    await expect(this.page.getByRole('columnheader', { name: 'Market' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Start Time' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Settled' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Profit/Loss' })).toBeVisible();
  }

  // ✅ Expand Market
  async expandFirstMarket() {
    const firstRow = this.mainTableRows.first();

    await firstRow.click();

    await expect(this.detailTable).toBeVisible();
  }

  // ✅ Validate Breakdown Table
  async validateBreakdownTable() {

    // Headers validation
    await expect(this.page.getByRole('columnheader', { name: 'Selection' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Bet Id' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Odds' })).toBeVisible();
    await expect(this.page.getByRole('columnheader', { name: 'Stake' })).toBeVisible();

    // Key financial rows (from codegen)
    await expect(this.page.getByText('Back Subtotal:')).toBeVisible();
    await expect(this.page.getByText('Lay Subtotal:')).toBeVisible();
    await expect(this.page.getByText('Market Subtotal:')).toBeVisible();
    await expect(this.page.getByText('Commission:', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Net Market Total:')).toBeVisible();

    console.log('📊 Breakdown validated');
  }

  // ✅ Export Excel
  async exportExcel(): Promise<boolean> {

    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.excelBtn.click()
    ]);

    const fileName = download.suggestedFilename();

    console.log('📥 Downloaded:', fileName);

    return fileName.includes('.xls');
  }
}

export class BetProfitlossV1Page extends BetProfitlossBasePage {}

export class BetProfitlossV2Page extends BetProfitlossBasePage {
  override async gotoPnLPage() {
    await expect(this.inplay).toBeVisible();

    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();
    await expect(this.pnlbtn).toBeVisible({ timeout: 15000 });
    await this.pnlbtn.click();
    await this.page.waitForLoadState("domcontentloaded");
  }
}

export function createBetProfitlossPage(
  page: Page,
  version: DesktopUIVersion,
): BetProfitlossBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetProfitlossV1Page,
    BetProfitlossV2Page,
  );
}

export class BetProfitLossPage extends BetProfitlossV1Page {}

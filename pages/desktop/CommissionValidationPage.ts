import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';
import * as XLSX from 'xlsx';

export abstract class CommissionValidationBasePage {

  readonly page: Page;
  tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.tableRows = page.locator('table tbody tr');
  }

  // =============================
  // 🔹 NAVIGATION
  // =============================

  async openAccountStatement() {

    await this.page
      .getByRole('button')
      .filter({ hasText: /^$/ })
      .click();

    await this.page
      .getByRole('menuitem', { name: 'Account Statement' })
      .click();

    await this.page.waitForLoadState('networkidle');
  }

  // =============================
  // 🔹 FILTER (Last 15 days)
  // =============================

  async applyLast15DaysFilter() {

    const today = new Date();
    const from = new Date();
    from.setDate(today.getDate() - 15);

    const format = (d: Date) =>
      `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;

    await this.page
      .getByRole('textbox', { name: 'From' })
      .fill(format(from));

    await this.page
      .getByRole('textbox', { name: 'To' })
      .fill(format(today));

    await this.page
      .getByRole('textbox', { name: 'To' })
      .press('Enter');

    await this.page.waitForLoadState('networkidle');

    console.log('✔ Filter applied: Last 15 days');
  }

  // =============================
  // 🔹 ROW EXTRACTION
  // =============================

  async getAllRows() {

    const rows = await this.tableRows.all();

    const data: any[] = [];

    for (const row of rows.slice(0, 100)) {

      const cells = await row.locator('td').all();
      if (cells.length < 10) continue;

      const description =
        (await cells[3].textContent())?.trim() || '';

      const type =
        (await cells[4].textContent())?.trim() || '';
      

      const debit =
        await this.safeNumber(cells[9]);

      const credit =
        await this.safeNumber(cells[10]);
        const balance =
  await this.safeNumber(cells[11]);

      data.push({
        description,
        type,
        debit,
        credit,
        balance
      });
    }

    return data;
  }

  // =============================
  // 🔹 BOOKMAKER CHECK
  // =============================

  isBookmaker(description: string) {
    return description?.includes('Bookmaker');
  }

  // =============================
  // 🔹 SAFE NUMBER
  // =============================

  async safeNumber(cell: Locator): Promise<number> {

    try {

      const text = await cell.textContent();
      if (!text) return 0;

      return parseFloat(
        text.replace(/[^0-9.-]+/g, '')
      ) || 0;

    } catch {
      return 0;
    }
  }
  

// =============================
// 🔹 DOWNLOAD EXCEL
// =============================

async downloadExcel(): Promise<string> {

  const [download] = await Promise.all([
    this.page.waitForEvent('download'),
    this.page.getByRole('button', { name: 'Excel' }).click()
  ]);

  const path = await download.path();

  if (!path) throw new Error('Excel download failed');

  console.log('✔ Excel downloaded');

  return path;
}

// =============================
// 🔹 PARSE EXCEL
// =============================

async parseExcel(filePath: string) {

  const workbook = XLSX.readFile(filePath);
  const sheet =
    workbook.Sheets[workbook.SheetNames[0]];

  const data =
    XLSX.utils.sheet_to_json(sheet);

  console.log(`✔ Excel rows: ${data.length}`);

  return data;
}
}

export class CommissionValidationV1Page extends CommissionValidationBasePage {}

export class CommissionValidationV2Page extends CommissionValidationBasePage {
  override async openAccountStatement() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "Account Statement",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
    await this.page.waitForLoadState("networkidle");
  }
}

export function createCommissionValidationPage(
  page: Page,
  version: DesktopUIVersion,
): CommissionValidationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    CommissionValidationV1Page,
    CommissionValidationV2Page,
  );
}

export class CommissionValidationPage extends CommissionValidationV1Page {}

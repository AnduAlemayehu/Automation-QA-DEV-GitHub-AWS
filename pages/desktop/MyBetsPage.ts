import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class MyBetsBasePage {
  constructor(protected page: Page) {}

  // =============================
  // 🔹 Navigate to My Bets
  // =============================
  
  async navigateToMyBets() {
    await this.page.getByRole('button').filter({ hasText: /^$/ }).click(); 
    await this.page.getByRole('menuitem', { name: 'My Bets' }).click();
  }

  // =============================
  // 🔹 Verify Page Loaded
  // =============================
  async verifyPageLoaded() {
   await expect(
    this.page.getByRole('heading', { name: 'My Bets' })
  ).toBeVisible();
  }

  async selectDateRange(range: string): Promise<number> {
    const start = Date.now();
 // this.dateDropdown = page.getByRole('combobox');
  //  const dateDropdown = this.page.getByRole('combobox', { name: 'Just for Today' }).locator('svg');
   const dateDropdown = this.page.getByText('Just for Today', { exact: true });

  //  const mainTableRows = this.page.locator('#pl-table tbody tr');
    await dateDropdown.click();
    await this.page.getByText(range).click();
   

    return Date.now() - start;
  }

  // =============================
  // 🔹 Select Main Tab
  // =============================
  async selectMainTab(tab: 'Current Bets' | 'Past Bets') {
    await this.page.getByRole('combobox', { name: /Current Bets|Past Bets/ }).click();
    await this.page.getByRole('option', { name: tab }).click();
  }

  // =============================
  // 🔹 Select Sub Filter
  // =============================
async selectSubFilter(filter: 'Matched Bets' | 'Unmatched Bets') {
  // Open dropdown
  await this.page.getByRole('combobox', { name: /Matched Bets|Unmatched Bets/ }).click();

  // Wait for dropdown panel (Angular Material overlay)
  const panel = this.page.locator('.cdk-overlay-pane');

  // Click exact visible option inside panel
  await panel.getByRole('option', { name: filter, exact: true }).click();
}

  // =============================
  // 🔹 Validate Table Headers
  // =============================
async validateTableHeaders() {
  const headers = this.page.locator('table thead th');

  const count = await headers.count();
  console.log(`🔍 Found ${count} columns`);

  const actualHeaders = await headers.allTextContents();

  // Clean text (remove icons, trim, lowercase)
  const cleanedHeaders = actualHeaders.map(h =>
    h.replace('unfold_more', '').trim().toLowerCase()
  );

  console.log('📊 Headers:', cleanedHeaders);

  const expectedHeaders = [
    'bet id',
    'matched date',
    'description',
    'type',
    'persistence',
    'odds',
    'price',
    'stake'
  ];

  for (const expected of expectedHeaders) {
    const found = cleanedHeaders.some(h => h.includes(expected));

    if (!found) {
      throw new Error(`❌ Missing header: ${expected}`);
    }
  }

  console.log('✔ Headers validated successfully');
}
  // =============================
  // 🔹 Validate Table Rows
  // =============================
  async validateTableRows() {
    const rows = this.page.locator('table tbody tr');
    const count = await rows.count();

    if (count === 0) {
      console.log('⚠️ No data found in table');
      return false;
    }

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const cells = row.locator('td');

      await expect(cells.nth(0)).not.toBeEmpty(); // Bet ID
      await expect(cells.nth(2)).not.toBeEmpty(); // Description
      await expect(cells.nth(3)).not.toBeEmpty(); // Type
      await expect(cells.nth(5)).not.toBeEmpty(); // Odds
      await expect(cells.nth(7)).not.toBeEmpty(); // Stake
    }

    return true;
  }

  // =============================
// 🔹 Verify Download Button Visible
// =============================

async verifyDownloadAvailable() {
  const excelBtn = this.page
    .getByRole('button', { name: /Excel|Download/i })
    .first();

  await expect(excelBtn).toBeVisible({ timeout: 15000 });
  await expect(excelBtn).toBeEnabled();
}

async waitForTableToLoad() {
  const rows = this.page.locator('table tbody tr');

  // wait until at least 1 row OR table stabilizes
  await this.page.waitForTimeout(10000); // small buffer (Angular)
  // await this.page.waitForTimeout(10000); // small buffer (Angular)

  // await expect(rows.first()).toBeVisible({ timeout: 10000 });
}

// =============================
// 🔹 Download Excel File
// =============================

async downloadExcel() {
  const excelBtn = this.page
    .getByRole('button', { name: /Excel|Download/i })
    .first();

  await expect(excelBtn).toBeEnabled(); // extra safety

  const [download] = await Promise.all([
    this.page.waitForEvent('download'),
    excelBtn.click()
  ]);

  const fileName = download.suggestedFilename();
   const filePath = await download.path();
  console.log(`⬇️ Downloaded file: ${fileName}`);

   return { fileName, filePath };
}
}

export class MyBetsV1Page extends MyBetsBasePage {}

export class MyBetsV2Page extends MyBetsBasePage {
  override async navigateToMyBets() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "My Bets",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }
}

export function createMyBetsPage(
  page: Page,
  version: DesktopUIVersion,
): MyBetsBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MyBetsV1Page,
    MyBetsV2Page,
  );
}

export class MyBetsPage extends MyBetsV1Page {}

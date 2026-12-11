import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class MyBetsUnmatchedBasePage {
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
}

export class MyBetsUnmatchedV1Page extends MyBetsUnmatchedBasePage {}

export class MyBetsUnmatchedV2Page extends MyBetsUnmatchedBasePage {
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

export function createMyBetsUnmatchedPage(
  page: Page,
  version: DesktopUIVersion,
): MyBetsUnmatchedBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MyBetsUnmatchedV1Page,
    MyBetsUnmatchedV2Page,
  );
}

export class MyBetsPage extends MyBetsUnmatchedV1Page {}

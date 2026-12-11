import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Page } from '@playwright/test';

export type PastBetsMainTab = 'Current Bets' | 'Past Bets';
export type PastBetsFilter =
  | 'Settled Bets'
  | 'Cancelled Bets'
  | 'Lapsed Bets'
  | 'Voided Bets';

export abstract class MyBetsPastCancelledBasePage {
  constructor(protected readonly page: Page) {}

  // =============================
  // Navigate to My Bets
  // =============================
  async navigateToMyBets(): Promise<void> {
    const menuButton = this.page
      .getByRole('button')
      .filter({ hasText: /^$/ })
      .first();

    await expect(menuButton).toBeVisible({ timeout: 15000 });
    await menuButton.click();

    const menuItem = this.page.getByRole('menuitem', {
      name: 'My Bets',
      exact: true,
    });

    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }

  // =============================
  // Verify page loaded
  // =============================
  async verifyPageLoaded(): Promise<void> {
    await expect(
      this.page.getByRole('heading', { name: 'My Bets' }),
    ).toBeVisible({ timeout: 15000 });
  }

  // =============================
  // Select main tab
  // =============================
  async selectMainTab(tab: PastBetsMainTab): Promise<void> {
    const periodSelect = this.page.locator(
      'mat-select[formcontrolname="period"]',
    );

    if (await periodSelect.count()) {
      await expect(periodSelect).toBeVisible({ timeout: 10000 });
      await periodSelect.click();

      const option = this.page.getByRole('option', {
        name: tab,
        exact: true,
      });

      await expect(option).toBeVisible({ timeout: 5000 });
      await option.click();
      await expect(periodSelect).toContainText(tab);
      return;
    }

    // Fallback for the older implementation.
    const fallbackSelect = this.page.getByRole('combobox', {
      name: /Current Bets|Past Bets/i,
    });

    await expect(fallbackSelect).toBeVisible({ timeout: 10000 });
    await fallbackSelect.click();

    const option = this.page.getByRole('option', {
      name: tab,
      exact: true,
    });

    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
  }

  // =============================
  // Select status filter
  // =============================
  async selectSubFilter(filter: PastBetsFilter): Promise<void> {
    const statusSelect = this.page.locator(
      'mat-select[formcontrolname="status"]',
    );

    if (await statusSelect.count()) {
      await expect(statusSelect).toBeVisible({ timeout: 10000 });
      await statusSelect.click();

      const option = this.page.getByRole('option', {
        name: filter,
        exact: true,
      });

      await expect(option).toBeVisible({ timeout: 5000 });
      await option.click();
      await expect(statusSelect).toContainText(filter);
      return;
    }

    // Fallback for the older implementation.
    const fallbackSelect = this.page.getByRole('combobox', {
      name: /Settled Bets|Cancelled Bets|Lapsed Bets|Voided Bets/i,
    });

    await expect(fallbackSelect).toBeVisible({ timeout: 10000 });
    await fallbackSelect.click();

    const option = this.page.getByRole('option', {
      name: filter,
      exact: true,
    });

    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
  }

  // =============================
  // Select date range
  // =============================
  async selectLast15Days(): Promise<void> {
    const rangeSelect = this.page.locator(
      'mat-select[formcontrolname="RANGE"]',
    );

    await expect(rangeSelect).toBeVisible({ timeout: 10000 });
    await rangeSelect.click();

    const option = this.page.getByRole('option', {
      name: 'Last 15 days',
      exact: true,
    });

    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();

    await expect(rangeSelect).toContainText('Last 15 days');
  }

  // =============================
  // Validate table headers
  // =============================
  async validateTableHeaders(): Promise<boolean> {
    const table = this.getBetsTable();
    const headers = table.locator('thead th');
    const count = await headers.count();

    if (count === 0) {
      throw new Error('Cancelled-bets table headers were not found');
    }

    const actualHeaders = (await headers.allTextContents()).map((text) =>
      this.cleanHeader(text),
    );

    console.log(`🔍 Found ${count} columns`);
    console.log('📊 Headers:', actualHeaders);

    const expectedHeaders = [
      'bet id',
      'description',
      'type',
      'odds',
      'stake',
    ];

    for (const expectedHeader of expectedHeaders) {
      const found = actualHeaders.some((header) =>
        header.includes(expectedHeader),
      );

      if (!found) {
        throw new Error(
          `Missing cancelled-bets table header: ${expectedHeader}. ` +
            `Actual headers: ${actualHeaders.join(', ')}`,
        );
      }
    }

    console.log('✔ Headers validated successfully');
    return true;
  }

  // =============================
  // Validate table rows
  // =============================
  async validateTableRows(): Promise<boolean> {
    const noBets = this.page.getByText('No Bets Found.', {
      exact: true,
    });

    if (await noBets.isVisible({ timeout: 3000 }).catch(() => false)) {
      console.log(
        'ℹ️ No Cancelled Bets found in the selected date range. ' +
          'This is a valid result.',
      );
      return false;
    }

    const table = this.getBetsTable();
    const tableVisible = await table
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    if (!tableVisible) {
      console.log(
        'ℹ️ Cancelled-bets table is not displayed; no data is available.',
      );
      return false;
    }

    const rows = table.locator('tbody tr');
    const count = await rows.count();

    if (count === 0) {
      console.log(
        'ℹ️ Cancelled-bets table contains no rows. ' +
          'This is a valid result.',
      );
      return false;
    }

    const headers = table.locator('thead th');
    const headerTexts = (await headers.allTextContents()).map((text) =>
      this.cleanHeader(text),
    );

    // These columns identify a real cancelled-bet row. Odds and stake can be
    // rendered empty by the application for cancelled bets, so they are not
    // required to contain text here.
    const requiredHeaders = ['bet id', 'description', 'type'];

    const columnIndexes = requiredHeaders.map((requiredHeader) =>
      headerTexts.findIndex((header) => header.includes(requiredHeader)),
    );

    if (columnIndexes.some((index) => index < 0)) {
      throw new Error(
        `Could not map cancelled-bets table columns: ${headerTexts.join(
          ', ',
        )}`,
      );
    }

    console.log(`🔍 Found ${count} cancelled-bet rows`);

    for (let rowIndex = 0; rowIndex < count; rowIndex++) {
      const cells = rows.nth(rowIndex).locator('td');
      const cellCount = await cells.count();

      for (const columnIndex of columnIndexes) {
        if (columnIndex >= cellCount) {
          throw new Error(
            `Row ${rowIndex} has ${cellCount} cells, but column ` +
              `${columnIndex} was expected.`,
          );
        }

        await expect(cells.nth(columnIndex)).not.toBeEmpty();
      }
    }

    console.log('✔ Cancelled-bets rows validated successfully');
    return true;
  }

  protected getBetsTable() {
    return this.page.locator(
      '.bets-wrapper.report-wrapper table',
    );
  }

  protected cleanHeader(text: string): string {
    return text
      .replace(/unfold_more/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
}

export class MyBetsPastCancelledV1Page extends MyBetsPastCancelledBasePage {}

export class MyBetsPastCancelledV2Page extends MyBetsPastCancelledBasePage {
  override async navigateToMyBets(): Promise<void> {
    const userButton = this.page.locator(
      '.v2-user-dropdown-wrapper button.user-text-dropdown-btn',
    );

    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole('menuitem', {
      name: 'My Bets',
      exact: true,
    });

    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }
}

export function createMyBetsPastCancelledPage(
  page: Page,
  version: DesktopUIVersion,
): MyBetsPastCancelledBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MyBetsPastCancelledV1Page,
    MyBetsPastCancelledV2Page,
  );
}

export class MyBetsPastPage extends MyBetsPastCancelledV1Page {}

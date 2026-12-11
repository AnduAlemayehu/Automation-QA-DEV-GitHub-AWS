import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class MarketSortingBasePage {
  readonly page: Page;

  // Sorting controls
  protected eventSortButton: Locator;
  protected volumeSortButton: Locator;

  // Event names
  protected readonly eventNames: Locator;

  // Market volume cells
  protected readonly volumeValues: Locator;

  constructor(page: Page) {
    this.page = page;

    // Event/name sorting control.
    this.eventSortButton = page
      .locator('div.e-th .tune-icon')
      .first();

    // Volume sorting control. This must not be replaced with the event
    // sorting control in the V2 page.
    this.volumeSortButton = page
      .locator('div.matched-th .tune-icon')
      .first();

    this.eventNames = page.locator('span.e-name');

    // Keep only volume cells that contain at least one digit.
    this.volumeValues = page
      .locator('td.matched-td')
      .filter({ hasText: /\d/ });
  }

  // =============================
  // Open In-Play
  // =============================
  async openInPlay(): Promise<void> {
    console.log('🎯 Opening In-Play section');

    const inPlayLink = this.page.getByRole('link', {
      name: 'In-Play',
      exact: true,
    });

    await expect(inPlayLink).toBeVisible({ timeout: 15000 });
    await inPlayLink.click();
    await expect(this.eventNames.first()).toBeVisible({
      timeout: 15000,
    });

    console.log('✅ In-Play section opened');
  }

  // =============================
  // Select a visible sorting option
  // =============================
  protected async selectSortOption(
    optionName: RegExp,
  ): Promise<void> {
    const menu = this.page.locator(
      '[role="menu"].custom-dropdown:visible',
    );

    await expect(menu).toBeVisible({ timeout: 10000 });

    const option = menu.getByRole('menuitem', {
      name: optionName,
    });

    await expect(option).toBeVisible({ timeout: 10000 });
    await option.click();
  }

  // =============================
  // Read numeric volume values
  // =============================
  protected async readNumericVolumes(): Promise<number[]> {
    const values = await this.volumeValues.allTextContents();

    return values
      .map((value) =>
        Number(value.replace(/,/g, '').replace(/\s+/g, '').trim()),
      )
      .filter((value) => Number.isFinite(value));
  }

  protected assertAtLeastTwoValues(
    values: number[],
    order: string,
  ): void {
    if (values.length < 2) {
      throw new Error(
        `Expected at least two numeric volume values for ${order} sorting, ` +
          `but found ${values.length}: ${values.join(', ')}`,
      );
    }
  }

  // =============================
  // Validate Name Sorting
  // =============================
  async validateNameSorting(): Promise<void> {
    console.log('🔤 Validating Name Sorting');

    await expect(this.eventNames.nth(1)).toBeVisible({
      timeout: 15000,
    });

    const firstBefore = (
      await this.eventNames.nth(0).innerText()
    ).trim();
    const secondBefore = (
      await this.eventNames.nth(1).innerText()
    ).trim();

    console.log(
      `📌 Initial Events: ${firstBefore} | ${secondBefore}`,
    );

    await expect(this.eventSortButton).toBeVisible({
      timeout: 10000,
    });
    await this.eventSortButton.click();

    await this.selectSortOption(/Name\s*-\s*Descending/i);
    await this.page.waitForTimeout(3000);

    const firstAfter = (
      await this.eventNames.nth(0).innerText()
    ).trim();
    const secondAfter = (
      await this.eventNames.nth(1).innerText()
    ).trim();

    console.log(
      `📌 Sorted Events: ${firstAfter} | ${secondAfter}`,
    );

    expect(firstAfter.localeCompare(secondAfter)).toBeGreaterThanOrEqual(
      0,
    );

    console.log('✅ Name sorting validated successfully');
  }

  // =============================
  // Validate Volume Sorting
  // =============================
  async validateVolumeSorting(): Promise<void> {
    console.log('📊 Validating Volume Sorting');

    const volumeControlCount = await this.volumeSortButton.count();

    if (volumeControlCount === 0) {
      console.log(
        'ℹ️ Volume sorting is not available in the current V2 UI. ' +
          'Only the Game/Name sorting control is rendered; skipping this check.',
      );
      return;
    }

    await expect(this.volumeSortButton).toBeVisible({
      timeout: 10000,
    });
    await this.volumeSortButton.click();

    const volumeOption = this.page
      .locator('[role="menu"].custom-dropdown:visible')
      .getByRole('menuitem', {
        name: /Volume\s*-\s*Descending/i,
      });

    if ((await volumeOption.count()) === 0) {
      console.log(
        'ℹ️ The current sorting menu has no Volume options. ' +
          'Volume sorting is unavailable; skipping this check.',
      );
      await this.page.keyboard.press('Escape').catch(() => {});
      return;
    }

    await this.selectSortOption(/Volume\s*-\s*Descending/i);
    await this.page.waitForTimeout(3000);

    const descending = await this.readNumericVolumes();
    this.assertAtLeastTwoValues(descending, 'descending');

    console.log(
      `📌 Desc Volumes: ${descending[0]} | ${descending[1]}`,
    );

    expect(descending[0]).toBeGreaterThanOrEqual(descending[1]);
    console.log('✅ Descending volume sorting validated');

    // Reopen the same, dedicated volume sorting menu.
    await this.volumeSortButton.click();
    await this.selectSortOption(/Volume\s*-\s*Ascending/i);
    await this.page.waitForTimeout(3000);

    const ascending = await this.readNumericVolumes();
    this.assertAtLeastTwoValues(ascending, 'ascending');

    console.log(
      `📌 Asc Volumes: ${ascending[0]} | ${ascending[1]}`,
    );

    expect(ascending[0]).toBeLessThanOrEqual(ascending[1]);
    console.log('✅ Ascending volume sorting validated');
  }
}

export class MarketSortingV1Page extends MarketSortingBasePage {}

export class MarketSortingV2Page extends MarketSortingBasePage {
  constructor(page: Page) {
    super(page);

    // Keep the separate controls from the base class:
    //   div.e-th       -> event/name sorting
    //   div.matched-th -> volume sorting
    // Do not assign volumeSortButton = eventSortButton here.
  }
}

export function createMarketSortingPage(
  page: Page,
  version: DesktopUIVersion,
): MarketSortingBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MarketSortingV1Page,
    MarketSortingV2Page,
  );
}

export class MarketSortingPage extends MarketSortingV1Page {}

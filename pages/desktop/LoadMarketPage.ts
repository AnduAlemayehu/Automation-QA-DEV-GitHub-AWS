import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";


import { Page, Locator, expect } from '@playwright/test';

export abstract class LoadMarketBasePage {
  protected page: Page;
  protected marketItems: Locator;

  constructor(page: Page) {
    this.page = page;

    this.marketItems =
      page.locator('tr.market-runner-row td');
  }

  /**
   * Opens the first available market and measures
   * the time until market runner data is displayed.
   */
  async openAndMeasureMarketLoadTime(): Promise<number> {
    const startTime = Date.now();

    // ---------------------------------------------------------
    // Find the first available market link
    // ---------------------------------------------------------

    const marketLink =
      this.page.locator('tr td:first-child a').first();

    await expect(marketLink).toBeVisible({
      timeout: 15_000,
    });

    console.log(
      '📈 Clicking first available market...'
    );

    await marketLink.click();

    // ---------------------------------------------------------
    // Wait for the market page/navigation to settle
    // ---------------------------------------------------------

    await this.page.waitForLoadState(
      'domcontentloaded'
    );

    // ---------------------------------------------------------
    // Wait for market runner data
    //
    // Do not call toBeVisible() first because the selector
    // may not exist immediately on a dynamic market page.
    // ---------------------------------------------------------

    await expect
      .poll(
        async () => {
          return await this.marketItems.count();
        },
        {
          timeout: 15_000,
          intervals: [500, 1000, 2000],
          message:
            'Waiting for market runner rows to appear',
        }
      )
      .toBeGreaterThan(0);

    // ---------------------------------------------------------
    // Make sure the first market item is visible
    // ---------------------------------------------------------

    await expect(
      this.marketItems.first()
    ).toBeVisible({
      timeout: 5_000,
    });

    const endTime = Date.now();

    const loadTimeSeconds =
      ((endTime - startTime) / 1000).toFixed(2);

    console.log(
      `⏱ Market page loaded in ${loadTimeSeconds} seconds`
    );

    return Number(loadTimeSeconds);
  }
}

export class LoadMarketV1Page extends LoadMarketBasePage {}

export class LoadMarketV2Page extends LoadMarketBasePage {}

export function createLoadMarketPage(
  page: Page,
  version: DesktopUIVersion,
): LoadMarketBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    LoadMarketV1Page,
    LoadMarketV2Page,
  );
}

export class LoadMarketPage extends LoadMarketV1Page {}

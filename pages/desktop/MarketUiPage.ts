import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class MarketUiBasePage {
  readonly page: Page;

  // Main container
  marketContainer: Locator;

  // Event Header
  eventHeader: Locator;
  eventTimer: Locator;

  // Market Tabs
  allMarketsTab: Locator;
  mainMarketTab: Locator;
  bookmakerTab: Locator;
  fancyTab: Locator;

  // Market Sections
  marketSections: Locator;

  // Market Headers
  marketHeaders: Locator;

  // Runner Names
  runnerNames: Locator;

  // Back/Lay labels
  backLabel: Locator;
  layLabel: Locator;

  // Odds Cells
  oddsCells: Locator;

 constructor(page: Page) {
  this.page = page;

  // Main market layout
  this.marketContainer =
    page.locator('app-market-layout');

  // Event header
  this.eventHeader =
    page.locator('.event-title');

  // Countdown timer
  this.eventTimer =
    page.locator('app-market-countdown');

  // Navigation tabs
  this.allMarketsTab =
    page.locator('#All\\ Markets');

  this.mainMarketTab =
    page.locator('#Main\\ Market');

  this.bookmakerTab =
    page.locator('#Bookmaker');

  this.fancyTab =
    page.locator('#Fancy');

  // Market sections
  this.marketSections =
    page.locator('app-market');

  // Market titles
  this.marketHeaders =
    page.locator('.market-title');

  // Runner rows
  this.runnerNames =
    page.locator('.runner .name span');

  // Back / Lay headers
  this.backLabel =
    page.locator('th').filter({
      hasText: 'Back',
    });

  this.layLabel =
    page.locator('th').filter({
      hasText: 'Lay',
    });

  // Odds cells
  this.oddsCells =
    page.locator('.odd-cell');

}

  // 🎯 Open Market Page
  async openMarketPage() {

    console.log('🎯 Opening Market Page');

    // Open first event
    const firstEvent = this.page.locator("a.event").first();

    await firstEvent.click();
    

     // Wait for market layout
  await expect(
    this.marketContainer
  ).toBeVisible({
    timeout: 15000,
  });

  // Wait for markets
  await expect(
    this.marketSections.first()
  ).toBeVisible({
    timeout: 15000,
  });

  console.log(
    '✅ Market page opened successfully'
  );
  }

  // 🧪 Validate Market Page UI
  async validateMarketPageUI() {
    console.log(
      '🧪 Validating Market Page UI'
    );

    // Event Header
    await expect(
      this.eventHeader
    ).toBeVisible();

    console.log(
      '✅ Event header is visible'
    );

    // Event Timer
    await expect(
      this.eventTimer
    ).toBeVisible();

    console.log(
      '✅ Event timer is visible'
    );

    // Tabs
    await expect(
      this.allMarketsTab
    ).toBeVisible();

    await expect(
      this.mainMarketTab
    ).toBeVisible();

    await expect(
      this.bookmakerTab
    ).toBeVisible();

    await expect(
      this.fancyTab
    ).toBeVisible();

    console.log(
      '✅ Market tabs validated'
    );

    // Market Sections
    const marketCount =
      await this.marketSections.count();

    expect(marketCount).toBeGreaterThan(0);

    console.log(
      `✅ Market sections validated: ${marketCount}`
    );

    // Market Headers
    const headersCount =
      await this.marketHeaders.count();

    expect(headersCount).toBeGreaterThan(0);

    console.log(
      `✅ Market headers validated: ${headersCount}`
    );

    // Runner Names
    const runnerCount =
      await this.runnerNames.count();

    expect(runnerCount).toBeGreaterThan(0);

    console.log(
      `✅ Runner names validated: ${runnerCount}`
    );

    // Back Label
    await expect(
      this.backLabel.first()
    ).toBeVisible();

    console.log(
      '✅ Back label visible'
    );

    // Lay Label
    await expect(
      this.layLabel.first()
    ).toBeVisible();

    console.log(
      '✅ Lay label visible'
    );

    // Odds Cells
    const oddsCount =
      await this.oddsCells.count();

    expect(oddsCount).toBeGreaterThan(0);

    console.log(
      `✅ Odds cells validated: ${oddsCount}`
    );

    console.log(
      '✅ Market Page UI validated successfully'
    );
  }
}

export class MarketUiV1Page extends MarketUiBasePage {}

export class MarketUiV2Page extends MarketUiBasePage {}

export function createMarketUiPage(
  page: Page,
  version: DesktopUIVersion,
): MarketUiBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MarketUiV1Page,
    MarketUiV2Page,
  );
}

export class MarketUiPage extends MarketUiV1Page {}

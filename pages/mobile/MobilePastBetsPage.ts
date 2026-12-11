import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobilePastBetsBasePage {
  protected readonly page: Page;

  protected readonly pastBetsLink: Locator;
  protected readonly typeFilter: Locator;
  protected readonly dateRangeFilter: Locator;

  protected abstract get menuButton(): Locator;

  constructor(page: Page) {
    this.page = page;

    this.pastBetsLink = this.page.getByText('Past Bets');

    this.typeFilter = this.page.locator(
      'app-custom-dropdown[label="Type"]'
    );

    this.dateRangeFilter = this.page
      .locator('.filter-card')
      .filter({
        hasText: 'Date Range',
      });
  }

  /**
   * Version-specific menu implementation
   */
  async openMenu(): Promise<void> {
    await this.menuButton.click();
  }

  async navigateToPastBets(): Promise<void> {
    await this.pastBetsLink.click();
  }

  async selectBetType(type: string): Promise<void> {
    await this.typeFilter
      .locator('.custom-dropdown')
      .click();

    await this.typeFilter
      .locator('.dropdown-item')
      .filter({ hasText: type })
      .click();
  }

  async selectLast15DaysFilter(): Promise<void> {
    await this.dateRangeFilter
      .locator('.custom-dropdown')
      .click();

    await this.page
      .locator('.dropdown-item')
      .filter({
        hasText: 'Last 15 days',
      })
      .click();
  }

  async verifySettledHeaders(): Promise<void> {
    const headers = [
      'Bet ID',
      'Settled',
      'Description',
      'Persist',
      'Odds',
      'Price',
      'Stake',
      'P/L',
    ];

    for (const header of headers) {
      await expect(
        this.page.getByRole('columnheader', {
          name: header,
        })
      ).toBeVisible();
    }
  }

  async verifyPastBetHeaders(): Promise<void> {
    const headers = [
      'Bet ID',
      'Placed',
      'Description',
      'Persist',
      'Odds',
      'Price',
      'Stake',
    ];

    for (const header of headers) {
      await expect(
        this.page.getByRole('columnheader', {
          name: header,
        })
      ).toBeVisible();
    }
  }

  async exportPastBets(): Promise<void> {
    const downloadPromise = this.page.waitForEvent('download');

    await this.page
      .getByRole('button', { name: 'Export' })
      .click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBeTruthy();

    console.log(
      `📥 Downloaded File: ${download.suggestedFilename()}`
    );
  }
}

export class MobilePastBetsFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobilePastBetsBasePage {
    switch (version) {
      case 'v1':
        console.log('🔧 Using Mobile Past Bets V1 POM');
        return new MobilePastBetsV1Page(page);

      case 'v2':
        console.log('🔧 Using Mobile Past Bets V2 POM');
        return new MobilePastBetsV2Page(page);

      case 'v3':
        return new MobilePastBetsV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`
        );
    }
  }
}

export class MobilePastBetsV1Page extends MobilePastBetsBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }
}

export class MobilePastBetsV2Page extends MobilePastBetsBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

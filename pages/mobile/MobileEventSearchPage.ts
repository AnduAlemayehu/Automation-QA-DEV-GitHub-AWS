import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileEventSearchBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Version-specific locators
  protected abstract get inPlayButton(): Locator;
  protected abstract get soccerTab(): Locator;
  protected abstract get searchInput(): Locator;
  protected abstract get eventRows(): Locator;
  protected abstract get eventDetailPage(): Locator;

  async verifyPageLoaded() {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });
  }

  async navigateToInPlay() {
    await this.inPlayButton.click();

    await expect(this.soccerTab).toBeVisible({
      timeout: 10000,
    });

    await this.soccerTab.click();

    await this.page.waitForTimeout(2000);
  }

  async captureFirstTeam(): Promise<string> {
    const firstRow = this.eventRows.first();

    await expect(firstRow).toBeVisible({
      timeout: 15000,
    });

    const texts = firstRow.locator('ion-text');

    const count = await texts.count();

    for (let i = 0; i < count; i++) {
      const text = (await texts.nth(i).textContent())?.trim() ?? '';

      if (
        text &&
        !text.toLowerCase().includes('in-play') &&
        !/^[\d,.]+$/.test(text)
      ) {
        console.log(`🎯 Searching for: ${text}`);

        return text;
      }
    }

    throw new Error('Unable to capture first team name.');
  }

  async searchEvent(searchText: string): Promise<number> {
    await expect(this.searchInput).toBeVisible({
      timeout: 10000,
    });

    await this.searchInput.fill('');

    const startTime = Date.now();

    await this.searchInput.fill(searchText);

    const resultList = this.page.getByRole('list');

    await expect(resultList).toBeVisible({
      timeout: 10000,
    });

    const firstResult = resultList.locator('>*').first();

    await expect(firstResult).toBeVisible({
      timeout: 10000,
    });

    const duration = Number(
      ((Date.now() - startTime) / 1000).toFixed(2)
    );

    console.log(`⏱ Search completed in ${duration}s`);

    return duration;
  }

  async openFirstSearchResult() {
    const resultList = this.page.getByRole('list');

    const firstResult = resultList.locator('>*').first();

    await expect(firstResult).toBeVisible({
      timeout: 10000,
    });

    await firstResult.click();
  }

  async validateMarketPage() {
    await expect(this.eventDetailPage).toBeVisible({
      timeout: 15000,
    });

    console.log('✅ Event detail page displayed');
  }
}

export class MobileEventSearchFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileEventSearchBasePage {
    switch (version) {
      case 'v1':
        return new MobileEventSearchV1Page(page);

      case 'v2':
        return new MobileEventSearchV2Page(page);

      case 'v3':
        return new MobileEventSearchV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileEventSearchV1Page extends MobileEventSearchBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get soccerTab(): Locator {
    return this.page.getByRole('tab', {
      name: /SOCCER/i,
    });
  }

  protected get searchInput(): Locator {
    return this.page.getByRole('textbox', {
      name: 'Find team, markets, events',
    });
  }

  protected get eventRows(): Locator {
    return this.page.locator('app-game-row');
  }

  protected get eventDetailPage(): Locator {
    return this.page.locator('app-event-detail');
  }
}

export class MobileEventSearchV2Page extends MobileEventSearchBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get soccerTab(): Locator {
    return this.page.getByRole('tab', {
      name: /SOCCER/i,
    });
  }

  protected get searchInput(): Locator {
    return this.page.locator(
      'input.exchange-header__search'
    );
  }

  protected get eventRows(): Locator {
    return this.page.locator('app-v2-game-row');
  }

  protected get eventDetailPage(): Locator {
    return this.page.locator('app-event-detail');
  }
}

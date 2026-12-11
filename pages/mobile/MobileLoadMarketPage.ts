import { Page, Locator } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileLoadMarketBasePage {
  protected readonly page: Page;

  protected readonly noEventsText: Locator;
  protected readonly marketContainer: Locator;
  protected readonly backButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.noEventsText = page.getByText('No events Found');

    // Common between V1/V2
    this.marketContainer = page.locator('.odds-row-container');

    this.backButton = page.locator(
      'ion-back-button, button:has-text("Back")',
    );
  }

  /**
   * Version-specific event locator.
   *
   * V1:
   *   div.primary-bottom-bordered
   *
   * V2:
   *   ion-text.event-name
   */
  protected abstract get inplayEvents(): Locator;

  /**
   * Version-specific sports locators.
   */
  protected abstract get sportsLocators(): Locator[];

  // ============================================
  // 1. IN-PLAY LOAD PERFORMANCE
  // ============================================

  async openAndMeasureLoadTime() {
    const startTime = Date.now();

    for (const sportLocator of this.sportsLocators) {
      await sportLocator.click();

      await this.page
        .getByRole('button', {
          name: /^In[- ]Play(?:\s+\d+)?$/i,
        })
        .click();

      let eventsFound: string[] | null = null;

      const timeout = 10000;
      const interval = 500;
      const startPoll = Date.now();

      while (Date.now() - startPoll < timeout) {
        const count = await this.inplayEvents.count();

        if (count > 0) {
          eventsFound =
            await this.inplayEvents.allTextContents();

          break;
        }

        if (
          await this.noEventsText
            .isVisible()
            .catch(() => false)
        ) {
          eventsFound = [];
          break;
        }

        await new Promise((resolve) =>
          setTimeout(resolve, interval),
        );
      }

      if (
        eventsFound &&
        eventsFound.length > 0
      ) {
        const endTime = Date.now();

        const loadTimeSeconds = Number(
          ((endTime - startTime) / 1000).toFixed(2),
        );

        console.log(
          `⏱ InPlay loaded in ${loadTimeSeconds} seconds`,
        );

        return {
          loadTime: loadTimeSeconds,
          events: eventsFound,
        };
      }
    }

    const endTime = Date.now();

    const loadTimeSeconds = Number(
      ((endTime - startTime) / 1000).toFixed(2),
    );

    console.log(
      `⏱ No InPlay events found after ${loadTimeSeconds} seconds`,
    );

    return {
      loadTime: loadTimeSeconds,
      events: [],
    };
  }

  // ============================================
  // 2. MARKET LOAD PERFORMANCE
  // ============================================

  async measureMarketLoadTime() {
    const startTime = Date.now();

    console.log('⚡ Opening first InPlay event...');

    await this.inplayEvents.first().click();

    const timeout = 10000;
    const interval = 500;
    const startPoll = Date.now();

    while (Date.now() - startPoll < timeout) {
      const count =
        await this.marketContainer.count();

      if (count > 0) {
        break;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, interval),
      );
    }

    const endTime = Date.now();

    const loadTimeSeconds = Number(
      ((endTime - startTime) / 1000).toFixed(2),
    );

    console.log(
      `⚡ Market loaded in ${loadTimeSeconds} seconds`,
    );

    return loadTimeSeconds;
  }
}

export class MobileLoadMarketPageFactory {

  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileLoadMarketBasePage {

    switch (version) {
      case 'v1':
        console.log(
          '🔧 Using Mobile Load Market V1 POM',
        );

        return new MobileLoadMarketV1Page(page);

      case 'v2':
        console.log(
          '🔧 Using Mobile Load Market V2 POM',
        );

        return new MobileLoadMarketV2Page(page);

      case 'v3':
        return new MobileLoadMarketV2Page(page);

      default:
        throw new Error(
          `❌ Unsupported Mobile UI version: ${version}`,
        );
    }
  }
}

export class MobileLoadMarketV1Page
  extends MobileLoadMarketBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================
  // V1 IN-PLAY EVENT LOCATOR
  // ============================================

  protected get inplayEvents(): Locator {
    return this.page.locator(
      'div.primary-bottom-bordered',
    );
  }

  // ============================================
  // V1 SPORTS LOCATORS
  // ============================================

  protected get sportsLocators(): Locator[] {
    return [
      this.page.getByLabel(
        'Soccer tab',
        { exact: true },
      ),

      this.page.getByLabel(
        'Tennis tab',
        { exact: true },
      ),

      this.page.getByLabel(
        'Cricket tab',
        { exact: true },
      ),

      this.page.getByRole('tab', {
        name: /Horse  tab/i,
      }),
    ];
  }
}

export class MobileLoadMarketV2Page
  extends MobileLoadMarketBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================
  // V2 IN-PLAY EVENT LOCATOR
  // ============================================

  protected get inplayEvents(): Locator {
    return this.page.getByRole('button', {
      name: 'View event',
    });
  }

  // ============================================
  // V2 SPORTS LOCATORS
  // ============================================

  protected get sportsLocators(): Locator[] {
    return [
      this.page.getByLabel(
        'Soccer tab',
        { exact: true },
      ),

      this.page.getByLabel(
        'Tennis tab',
        { exact: true },
      ),

      this.page.getByLabel(
        'Cricket tab',
        { exact: true },
      ),

      this.page.getByLabel(
        'Horse tab',
        { exact: true },
      ),
    ];
  }
}

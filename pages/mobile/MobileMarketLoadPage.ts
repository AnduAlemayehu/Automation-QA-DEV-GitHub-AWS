import { Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileLoadMarketBase {
  protected readonly page: Page;

  protected readonly noEventsText: Locator;
  protected abstract readonly inplayEvents: Locator;
  protected abstract readonly marketContainer: Locator;

  constructor(page: Page) {
    this.page = page;

    this.noEventsText = page.getByText('No events Found', {
      exact: true,
    });
  }

  // ==========================================
  // INPLAY SPEED
  // ==========================================

  async openAndMeasureLoadTime(): Promise<{
    loadTime: number;
    events: string[];
  }> {
    const sportsLocators = this.getSportsLocators();

    const startTime = Date.now();

    for (const sportLocator of sportsLocators) {
      try {
        console.log('🏏⚽🎾 Checking sport...');

        await sportLocator.click({
          timeout: 10000,
        });

        await this.page
          .getByRole('button', {
            name: /^In[- ]Play(?:\s+\d+)?$/i,
            exact: true,
          })
          .click({
            timeout: 10000,
          });

        const eventsFound = await this.waitForInPlayEvents();

        if (eventsFound.length > 0) {
          const loadTimeSeconds = Number(
            ((Date.now() - startTime) / 1000).toFixed(2),
          );

          console.log(
            `⏱ InPlay loaded in ${loadTimeSeconds} seconds`,
          );

          console.log(
            `📊 Events found: ${eventsFound.length}`,
          );

          return {
            loadTime: loadTimeSeconds,
            events: eventsFound,
          };
        }
      } catch (error) {
        console.log(
          '⚠️ Sport did not provide usable InPlay events. Trying next sport...',
        );
      }
    }

    const loadTimeSeconds = Number(
      ((Date.now() - startTime) / 1000).toFixed(2),
    );

    console.log(
      `⏱ No InPlay events found after ${loadTimeSeconds} seconds`,
    );

    return {
      loadTime: loadTimeSeconds,
      events: [],
    };
  }

  // ==========================================
  // WAIT FOR INPLAY EVENTS
  // ==========================================

  private async waitForInPlayEvents(): Promise<string[]> {
    const timeout = 10000;
    const interval = 500;
    const startPoll = Date.now();

    while (Date.now() - startPoll < timeout) {
      const eventCount = await this.inplayEvents.count();

      if (eventCount > 0) {
        const events = await this.inplayEvents.allTextContents();

        const validEvents = events
          .map((event) => event.trim())
          .filter((event) => event.length > 0);

        if (validEvents.length > 0) {
          return validEvents;
        }
      }

      const noEventsVisible =
        await this.noEventsText.isVisible().catch(() => false);

      if (noEventsVisible) {
        return [];
      }

      await this.page.waitForTimeout(interval);
    }

    return [];
  }

  // ==========================================
  // MARKET SPEED
  // ==========================================

  async measureMarketLoadTime(): Promise<number> {
    console.log('⚡ Opening first InPlay event...');

    const eventCount = await this.inplayEvents.count();

    if (eventCount === 0) {
      console.warn(
        '⚠️ Cannot measure market speed because no InPlay events were found',
      );

      return 0;
    }

    const startTime = Date.now();

    const event = this.inplayEvents
      .filter({
        hasText: /\S/,
      })
      .first();

    await event
      .locator('xpath=ancestor::app-v2-game-row')
      .locator('button.absolute.inset-0.z-0')
      .click();

    const timeout = 10000;
    const interval = 300;
    const startPoll = Date.now();

    let marketLoaded = false;

    while (Date.now() - startPoll < timeout) {
      const count = await this.marketContainer.count();

      if (count > 0) {
        marketLoaded = true;
        break;
      }

      await this.page.waitForTimeout(interval);
    }

    const loadTimeSeconds = Number(
      ((Date.now() - startTime) / 1000).toFixed(2),
    );

    if (marketLoaded) {
      console.log(
        `⚡ Market loaded in ${loadTimeSeconds} seconds`,
      );
    } else {
      console.warn(
        `⚠️ Market did not load within timeout. Elapsed: ${loadTimeSeconds} seconds`,
      );
    }

    return loadTimeSeconds;
  }

  // ==========================================
  // VERSION-SPECIFIC SPORTS LOCATORS
  // ==========================================

  protected abstract getSportsLocators(): Locator[];
}

export class MobileLoadMarketFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileLoadMarketBase {
    switch (version) {
      case 'v1':
        console.log(
          '🔧 Using Mobile Load Market V1 POM',
        );

        return new MobileLoadMarketV1(page);

      case 'v2':
        console.log(
          '🔧 Using Mobile Load Market V2 POM',
        );

        return new MobileLoadMarketV2(page);

      case 'v3':
        return new MobileLoadMarketV2(page);

      default:
        throw new Error(
          `❌ Unsupported mobile version: ${version}`,
        );
    }
  }
}

export class MobileLoadMarketV1 extends MobileLoadMarketBase {
  protected readonly inplayEvents: Locator;
  protected readonly marketContainer: Locator;

  constructor(page: Page) {
    super(page);

    // ==========================================
    // V1 INPLAY EVENTS
    // ==========================================

    this.inplayEvents = page.locator(
      'div.primary-bottom-bordered',
    );

    // ==========================================
    // V1 MARKET PAGE
    // ==========================================

    this.marketContainer = page.locator(
      '.odds-row-container',
    );
  }

  protected getSportsLocators(): Locator[] {
    return [
      this.page.getByLabel('Soccer tab', {
        exact: true,
      }),

      this.page.getByLabel('Tennis tab', {
        exact: true,
      }),

      this.page.getByLabel('Cricket tab', {
        exact: true,
      }),

      this.page.getByRole('tab', {
        name: /Horse\s+tab/i,
      }),
    ];
  }
}

export class MobileLoadMarketV2 extends MobileLoadMarketBase {
  protected readonly inplayEvents: Locator;
  protected readonly marketContainer: Locator;

  constructor(page: Page) {
    super(page);

    // ==========================================
    // V2 INPLAY EVENTS
    // ==========================================

    this.inplayEvents = page.locator(
      'ion-text.event-name',
    );

    // ==========================================
    // V2 MARKET PAGE
    // ==========================================
    //
    // V2 markup previously used:
    // .exchange-market-section__header h2
    // .exchange-market-section__content
    // app-odds-market-block
    //
    // Use the actual market block as the
    // "market loaded" indicator.
    //

    this.marketContainer = page.locator(
      'app-odds-market-block',
    );
  }

  protected getSportsLocators(): Locator[] {
    return [
      this.page.getByLabel('Soccer tab', {
        exact: true,
      }),

      this.page.getByLabel('Tennis tab', {
        exact: true,
      }),

      this.page.getByLabel('Cricket tab', {
        exact: true,
      }),

      this.page.getByLabel('Horse tab', {
        exact: true,
      }),
    ];
  }
}

import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileEventLimitBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  protected abstract get inPlayButton(): Locator;

  async verifyPageLoaded() {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });
  }

  async navigateToInPlay() {
    await this.inPlayButton.click();

    // Give the In Play page time to render.
    await expect(this.page.getByRole('tab').first()).toBeVisible({
      timeout: 15000,
    }).catch(() => {});
  }

  async validateEventLimit() {
    const sports = [
      'SOCCER',
      'TENNIS',
      'CRICKET',
      'HORSE',
      'GREYHOUND',
    ];

    let totalEvents = 0;

    for (const sport of sports) {
      console.log(`\n🏆 Checking ${sport}`);

      const tab = this.page.getByRole('tab', {
        name: new RegExp(sport, 'i'),
      });

      if (!(await tab.isVisible().catch(() => false))) {
        console.log(`⚠️ ${sport} tab not found`);
        continue;
      }

      await tab.click();

      await this.page.waitForTimeout(2000);

      const noEvents = this.page
        .getByText('No events Found')
        .first();

      if (await noEvents.isVisible().catch(() => false)) {
        console.log(`⚠️ ${sport}: No events`);
        continue;
      }

      const events = this.page.locator('app-game-row');

      const count = await events.count();
      totalEvents += count;

      console.log(`📊 ${sport}: ${count} events`);

      expect(
        count,
        `${sport} contains more than 75 events`,
      ).toBeLessThanOrEqual(75);

      console.log(`✅ ${sport} passed`);
    }

    expect(
      totalEvents,
      'No events were available to validate the 75-event limit',
    ).toBeGreaterThan(0);
  }
}

export class MobileEventLimitFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileEventLimitBasePage {
    switch (version) {
      case 'v1':
        return new MobileEventLimitV1Page(page);

      case 'v2':
        return new MobileEventLimitV2Page(page);

      case 'v3':
        return new MobileEventLimitV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`,
        );
    }
  }
}

export class MobileEventLimitV1Page extends MobileEventLimitBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }
}

export class MobileEventLimitV2Page extends MobileEventLimitBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }
}

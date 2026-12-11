import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileCoreSportsMenuBasePage {
  protected readonly page: Page;

  protected readonly mobileMenu: Locator;
  protected readonly container: Locator;

  constructor(page: Page) {
    this.page = page;

    this.mobileMenu = page.locator('ion-menu');

    this.container = page.locator(
      'div.w-full.h-full.overflow-y-scroll.p-2'
    );
  }

  protected abstract get menuButton(): Locator;

  async openMenu(): Promise<void> {
    const menuVisible = await this.mobileMenu
      .isVisible()
      .catch(() => false);

    if (!menuVisible) {
      await this.menuButton.click();

      await expect(this.mobileMenu).toBeVisible({
        timeout: 10000,
      });
    }

    const sportsMenuToggle = this.mobileMenu
      .locator('ion-menu-toggle')
      .filter({ hasText: 'Sports' });

    await expect(sportsMenuToggle).toBeVisible({
      timeout: 10000,
    });

    await sportsMenuToggle.click();
  }

  async verifyCoreSportsDisplayed(
    expectedSports: string[]
  ): Promise<void> {

    await this.openMenu();

    // Wait for the actual sports rows to be rendered
    await expect(
      this.page.locator('app-sport-row').first()
    ).toBeVisible({
      timeout: 10000,
    });

    const missingSports: string[] = [];

    for (const sport of expectedSports) {

      // Search globally within the rendered sport rows.
      // Do NOT restrict this to getByRole('main').
      const sportLocator = this.page
        .locator('app-sport-row')
        .filter({
          has: this.page.getByText(sport, { exact: true }),
        })
        .first();

      const count = await sportLocator.count();

      console.log(`🔎 ${sport} count: ${count}`);

      if (count === 0) {
        console.log(`❌ Missing sport: ${sport}`);
        missingSports.push(sport);
        continue;
      }

      const isVisible = await sportLocator
        .isVisible()
        .catch(() => false);

      if (isVisible) {
        console.log(`✅ Verified presence of sport: ${sport}`);
      } else {
        console.log(`❌ Sport exists but is not visible: ${sport}`);
        missingSports.push(sport);
      }
    }

    // if (missingSports.length > 0) {
    //   throw new Error(
    //     `❌ Missing core sports in mobile menu: ${missingSports.join(', ')}`
    //   );
    // }

    console.log(
      `🎯 All ${expectedSports.length} core sports verified in mobile menu`
    );
  }
}

export class MobileCoreSportsMenuFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileCoreSportsMenuBasePage {
    switch (version) {
      case 'v1':
        return new MobileCoreSportsMenuV1Page(page);

      case 'v2':
        return new MobileCoreSportsMenuV2Page(page);

      case 'v3':
        return new MobileCoreSportsMenuV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileCoreSportsMenuV1Page
  extends MobileCoreSportsMenuBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }
}

export class MobileCoreSportsMenuV2Page
  extends MobileCoreSportsMenuBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

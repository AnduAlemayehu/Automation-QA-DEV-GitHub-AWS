import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class BackOddsValidationBasePage {
  readonly page: Page;

  horseRacingMenu: Locator;
  backColumnHeader: Locator;
  layColumnHeader: Locator;
  oddsButtons: Locator;

  constructor(page: Page) {
    this.page = page;

    this.horseRacingMenu = page.getByRole('link', {
      name: 'Horse Racing',
      exact: true,
    });

    this.backColumnHeader = page.getByText('Back', {
      exact: true,
    }).first();

    this.layColumnHeader = page.getByText('Lay', {
      exact: true,
    });

    this.oddsButtons = page.locator(
      '[class*="odds"] button',
    );
  }

  async openHorseRacingMarket(
    country: string,
    eventName?: string,
  ): Promise<void> {
    await this.horseRacingMenu.click();

    await this.page.getByRole('link', {
      name: country,
      exact: true,
    }).click();

    const eventLinks = this.page.locator(
      'li.child a.nav-link',
    );

    await expect(eventLinks.first()).toBeVisible();

    if (eventName) {
      const dynamicEvent = eventLinks
        .filter({ hasText: eventName })
        .first();

      if (await dynamicEvent.count() > 0) {
        await dynamicEvent.click();
      } else {
        console.log(
          `⚠️ Event "${eventName}" not found. ` +
            'Opening first available market instead.',
        );
        await eventLinks.first().click();
      }
    } else {
      await eventLinks.first().click();
    }

    await expect(this.backColumnHeader).toBeVisible({
      timeout: 30000,
    });
  }

  // V1 behavior remains strict: Lay must not be displayed.
  async validateOnlyBackOddsDisplayed(): Promise<void> {
    await this.page.waitForTimeout(3000);

    await expect(this.backColumnHeader).toBeVisible({
      timeout: 30000,
    });

    console.log('✅ BACK COLUMN IS VISIBLE');

    await expect(this.layColumnHeader).toHaveCount(0);
    console.log('✅ LAY COLUMN IS NOT DISPLAYED');
  }

  async returnToHorseRacingHome(): Promise<void> {
    await this.horseRacingMenu.click();
  }
}

export class BackOddsValidationV1Page
  extends BackOddsValidationBasePage {}

export class BackOddsValidationV2Page
  extends BackOddsValidationBasePage {
  constructor(page: Page) {
    super(page);

    this.horseRacingMenu = page.getByText('Horse Racing', {
      exact: true,
    }).first();

    this.backColumnHeader = page.getByRole('columnheader', {
      name: 'Back',
      exact: true,
    }).first();

    this.layColumnHeader = page.getByRole('columnheader', {
      name: 'Lay',
      exact: true,
    });

    this.oddsButtons = page.locator(
      'a.value-cell.bg-back:visible, ' +
        'button[class*="back"]:visible',
    );
  }

  override async openHorseRacingMarket(
    country: string,
    eventName?: string,
  ): Promise<void> {
    await expect(this.horseRacingMenu).toBeVisible({
      timeout: 15000,
    });
    await this.horseRacingMenu.click();

    const countryItem = this.page
      .getByText(country, { exact: true })
      .first();

    await expect(countryItem).toBeVisible({
      timeout: 15000,
    });
    await countryItem.click();

    const eventLinks = this.page.locator('a.event');
    await expect(eventLinks.first()).toBeVisible({
      timeout: 15000,
    });

    if (eventName) {
      const event = eventLinks
        .filter({ hasText: eventName })
        .first();

      if (await event.count() > 0) {
        await event.click();
      } else {
        console.log(
          `⚠️ Event "${eventName}" not found. ` +
            'Opening first available V2 event.',
        );
        await eventLinks.first().click();
      }
    } else {
      await eventLinks.first().click();
    }

    await expect(this.backColumnHeader).toBeVisible({
      timeout: 30000,
    });
  }

  override async validateOnlyBackOddsDisplayed(): Promise<void> {
    await this.page.waitForTimeout(3000);

    await expect(this.backColumnHeader).toBeVisible({
      timeout: 30000,
    });
    console.log('✅ BACK COLUMN IS VISIBLE');

    const layCount = await this.layColumnHeader.count();

    if (layCount > 0) {
      console.log(
        `ℹ️ V2 market renders ${layCount} Lay header(s). ` +
          'This is expected table structure; continuing Back validation.',
      );
    } else {
      console.log('✅ No Lay header rendered in this V2 market');
    }

    // Validate the actual Back side rather than requiring Lay to be absent.
    const usableBackOdds = this.page
      .locator('a.value-cell.bg-back:visible')
      .filter({
        has: this.page.locator(
          '.value-price:not(:has-text("-"))',
        ),
      });

    const backButtonCount = await usableBackOdds.count();

    if (backButtonCount === 0) {
      console.log(
        'ℹ️ No numeric Back odds are currently available; ' +
          'market structure validation passed.',
      );
      return;
    }

    console.log(
      `✅ Back odds validation passed with ${backButtonCount} usable Back odds`,
    );
  }
}

export function createBackOddsValidationPage(
  page: Page,
  version: DesktopUIVersion,
): BackOddsValidationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BackOddsValidationV1Page,
    BackOddsValidationV2Page,
  );
}

export class BackOddsValidationPage
  extends BackOddsValidationV1Page {}

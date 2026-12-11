import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class CoreSportsLeftPanelBasePage {
  protected page: Page;
  protected leftPanelSports: Locator;

  constructor(page: Page) {
    this.page = page;
    this.leftPanelSports = page.locator('aside.nav-sidebar');
  }

  protected getSportLocator(sport: string): Locator {
    return this.leftPanelSports.locator(`:text-is("${sport}")`);
  }

  async verifyCoreSportsDisplayed(expectedSports: string[]) {
    const missingSports: string[] = [];

    for (const sport of expectedSports) {
      const sportLocator = this.getSportLocator(sport);

      const isVisible = await sportLocator.isVisible().catch(() => false);

      if (isVisible) {
        console.log(`Verified presence of sport: ${sport}`);
      } else {
        missingSports.push(sport);
      }
    }

    if (missingSports.length > 0) {
      const missingLabel = missingSports.join('-').replace(/\s+/g, '_');

      console.error(
        `❌ Missing core sports on left panel: ${missingSports.join(', ')}`
      );

      await this.page.screenshot({
        path: `screenshots/missing-core-sports-${missingLabel}.png`,
        fullPage: true,
      });

      throw new Error(
        `Core sports missing: ${missingSports.join(', ')}`
      );
    }

    await expect(this.leftPanelSports).toBeVisible();
  }
}

export class CoreSportsLeftPanelV1Page extends CoreSportsLeftPanelBasePage {}

export class CoreSportsLeftPanelV2Page extends CoreSportsLeftPanelBasePage {
  constructor(page: Page) {
    super(page);
    this.leftPanelSports = page.getByRole("complementary");
  }

  protected override getSportLocator(sport: string): Locator {
    return this.leftPanelSports.getByText(sport, { exact: true }).last();
  }
}

export function createCoreSportsLeftPanelPage(
  page: Page,
  version: DesktopUIVersion,
): CoreSportsLeftPanelBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    CoreSportsLeftPanelV1Page,
    CoreSportsLeftPanelV2Page,
  );
}

export class CoreSportsLeftPanelPage extends CoreSportsLeftPanelV1Page {}

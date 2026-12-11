import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class SportsTabBasePage {
  constructor(protected page: Page) {}

  getTab(sport: string) {
    return this.page
      .locator('app-home')
      .getByRole('link', { name: sport, exact: true });
  }

  getFirstEvent() {
    return this.page
      .getByRole('link')
      .filter({ hasText: ' v ' })
      .first();
  }

  async switchSportAndMeasure(sport: string): Promise<number> {

    const tab = this.getTab(sport);
    const firstEvent = this.getFirstEvent();

    const start = performance.now();

    await tab.click();

    // ✅ ONLY wait for UI readiness (no comparison)
    await expect(firstEvent).toBeVisible({
      timeout: 10000
    });

    const end = performance.now();

    return (end - start) / 1000;
  }
}

export class SportsTabV1Page extends SportsTabBasePage {}

export class SportsTabV2Page extends SportsTabBasePage {}

export function createSportsTabPage(
  page: Page,
  version: DesktopUIVersion,
): SportsTabBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    SportsTabV1Page,
    SportsTabV2Page,
  );
}

export class SportsTabPage extends SportsTabV1Page {}

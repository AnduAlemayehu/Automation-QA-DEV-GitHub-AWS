import {
  expect,
  Locator,
  Page,
} from "@playwright/test";

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

export abstract class InPlayEventsBasePage {
  protected readonly page: Page;

  protected inplayContainer: Locator;
  protected inplayEvents: Locator;
  protected inPlayMenu: Locator;

  constructor(page: Page) {
    this.page = page;

    this.inplayContainer = page.locator(
      "mat-drawer-content.mat-drawer-content.content-wrapper.shrunk-right.shrunk-left",
    );

    this.inplayEvents = page.locator(
      "tr td:first-child a",
    );

    this.inPlayMenu = page
      .locator("a, button")
      .filter({
        hasText: "In-Play",
      })
      .first();
  }

  async openAndMeasureLoadTime(): Promise<number> {
    await expect(this.inPlayMenu).toBeVisible({
      timeout: 15000,
    });

    await this.page
      .locator(
        ".cdk-overlay-backdrop, .loading, .spinner",
      )
      .waitFor({
        state: "detached",
        timeout: 15000,
      })
      .catch(() => undefined);

    const startTime = Date.now();

    await this.inPlayMenu.click();

    await expect(this.inplayContainer).toBeVisible({
      timeout: 15000,
    });

    await expect
      .poll(
        async () => this.inplayEvents.count(),
        {
          timeout: 15000,
          intervals: [500],
        },
      )
      .toBeGreaterThan(0);

    const endTime = Date.now();

    const loadTimeSeconds = Number(
      ((endTime - startTime) / 1000).toFixed(2),
    );

    console.log(
      `⏱ In-Play events loaded in ${loadTimeSeconds} seconds`,
    );

    return loadTimeSeconds;
  }
}

export class InPlayEventsV1Page
  extends InPlayEventsBasePage {
  constructor(page: Page) {
    super(page);

    this.inPlayMenu = page
      .locator("a, button")
      .filter({
        hasText: "In-Play",
      })
      .first();

    this.inplayContainer = page.locator(
      "mat-drawer-content.mat-drawer-content.content-wrapper.shrunk-right.shrunk-left",
    );

    this.inplayEvents = page.locator(
      "tr td:first-child a",
    );
  }
}

export class InPlayEventsV2Page
  extends InPlayEventsBasePage {
  constructor(page: Page) {
    super(page);

    // Version 2 navigation from the supplied DOM:
    // <a class="v2-nav-item"> In-Play </a>
    this.inPlayMenu = page
      .locator("a.v2-nav-item")
      .filter({
        hasText: "In-Play",
      })
      .first();

    // Version 2 layout from the supplied DOM:
    // <mat-drawer-container class="... main-wrapper compact-main-wrapper ...">
    this.inplayContainer = page.locator(
      "mat-drawer-container.main-wrapper.compact-main-wrapper",
    );

    // Keep the shared event locator unless the Version 2 event-row
    // markup is different after navigation.
    this.inplayEvents = page.locator(
      "tr td:first-child a",
    );
  }
}

export function createInPlayEventsPage(
  page: Page,
  version: DesktopUIVersion,
): InPlayEventsBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    InPlayEventsV1Page,
    InPlayEventsV2Page,
  );
}

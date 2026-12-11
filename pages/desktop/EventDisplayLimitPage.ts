import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

// ============================================
// FILE:
// pages/desktop/EventDisplayLimitPage.ts
// ============================================

import { Page, Locator, expect }
from '@playwright/test';

export abstract class EventDisplayLimitBasePage {

  readonly page: Page;

  // DEFAULT EVENTS
  defaultEventCards: Locator;

  // IN-PLAY EVENTS
  inPlayEventCards: Locator;

  // IN-PLAY TAB
  inPlayTab: Locator;

  constructor(page: Page) {

    this.page = page;

    // UPDATE THESE LOCATORS
    // WITH ACTUAL EVENT LOCATORS

   

    this.defaultEventCards =
  page.locator('a:has-text(" v ")');

this.inPlayEventCards =
  page.locator('a:has-text(" v ")');

    this.inPlayTab =
      page.getByRole('link', {
        name: 'In-Play',
        exact: true
      });
  }

  // ============================================
  // WAIT PAGE LOAD
  // ============================================

  async waitForPageReady() {

    await this.page.waitForLoadState(
      'networkidle'
    );

    await this.page.waitForTimeout(2000);
  }

  // ============================================
  // AUTO SCROLL
  // ============================================

  async autoScroll() {

    console.log('\n⏳ START AUTO SCROLL\n');

    let previousCount = 0;
    let stableRounds = 0;

    while (stableRounds < 3) {

      await this.page.mouse.wheel(0, 5000);

      await this.page.waitForTimeout(2000);

      const currentCount =
  await this.page
    .locator('a:has-text(" v ")')
    .count();

      // console.log(
      //   `CURRENT EVENT COUNT: ${currentCount}`
      // );

      if (currentCount === previousCount) {

        stableRounds++;

      } else {

        stableRounds = 0;
      }

      previousCount = currentCount;
    }

    console.log('\n✔ AUTO SCROLL COMPLETE\n');
  }

  // ============================================
  // DEFAULT PAGE EVENT COUNT
  // ============================================

  async getDefaultEventCount(): Promise<number> {

    const count =
      await this.defaultEventCards.count();

    console.log(
      `✔ DEFAULT PAGE EVENTS: ${count}`
    );

    return count;
  }

  // ============================================
  // OPEN IN-PLAY
  // ============================================

  async openInPlayPage() {

    await this.inPlayTab.click();

    await this.waitForPageReady();

    console.log('✔ In-Play page opened');
  }

  // ============================================
  // IN-PLAY EVENT COUNT
  // ============================================

  async getInPlayEventCount(): Promise<number> {

    const count =
      await this.inPlayEventCards.count();

    console.log(
      `✔ IN-PLAY EVENTS: ${count}`
    );

    return count;
  }
}

export class EventDisplayLimitV1Page extends EventDisplayLimitBasePage {}

export class EventDisplayLimitV2Page extends EventDisplayLimitBasePage {}

export function createEventDisplayLimitPage(
  page: Page,
  version: DesktopUIVersion,
): EventDisplayLimitBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    EventDisplayLimitV1Page,
    EventDisplayLimitV2Page,
  );
}

export class EventDisplayLimitPage extends EventDisplayLimitV1Page {}

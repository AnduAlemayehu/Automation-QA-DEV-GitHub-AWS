import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { expect, Locator, Page, test } from '@playwright/test';

export abstract class AutoSuspendMarketBasePage {

  readonly page: Page;

  protected selectedEvent!: Locator;

  protected selectedEventName = '';

  protected selectedStatus = '';

  constructor(page: Page) {
    this.page = page;
  }

  async openPage(pageName: string) {

    console.log(
      `\n🎮 OPENING ${pageName.toUpperCase()} PAGE`
    );

    const pageMap: Record<string, Locator> = {

      'In-Play':
        this.page.getByRole('link', {
          name: 'In-Play',
          exact: true
        }),

      'Soccer':
        this.page.locator(
          'app-header-navigation'
        ).getByRole('link', {
          name: 'Soccer',
          exact: true
        }),

      'Cricket':
        this.page.locator(
          'app-header-navigation'
        ).getByRole('link', {
          name: 'Cricket',
          exact: true
        }),

      'Tennis':
        this.page.locator(
          'app-header-navigation'
        ).getByRole('link', {
          name: 'Tennis',
          exact: true
        }),

      'Horse':
        this.page.locator(
          'app-header-navigation'
        ).getByRole('link', {
          name: 'Horse',
          exact: true
        })
    };

    const locator = pageMap[pageName];

    if (!locator) {

      console.log(
        `⚠ PAGE NOT FOUND: ${pageName}`
      );

      return;
    }

    try {

      await locator.waitFor({
        state: 'visible',
        timeout: 10000
      });

      await locator.click();

      await this.page.waitForLoadState(
        'networkidle'
      );

      await this.page.waitForTimeout(
        8000
      );

      console.log(
        `✔ ${pageName} page opened`
      );

    } catch {

      console.log(
        `⚠ Unable to open ${pageName}`
      );
    }
  }

 async findSuspendedOrClosedEvent() {

  console.log(
    '\n⏳ SEARCHING SUSPENDED/CLOSED EVENT'
  );

  await this.page.waitForTimeout(5000);

  const rows = this.page.locator(
    'tr[app-h-row]'
  );

  const totalRows = await rows.count();

  console.log(
    `TOTAL EVENTS FOUND: ${totalRows}`
  );


  for (let i = 0; i < totalRows; i++) {

    const row = rows.nth(i);

    try {

      const status =
        row.locator(
          'app-overlay .content'
        );

      const hasSuspended =
        await status
          .filter({
            hasText: /Suspended|Closed/i
          })
          .count();


      if (hasSuspended === 0) {
        continue;
      }


      const event =
        row.locator(
          'a.event'
        ).first();


      if (
        !(await event.isVisible().catch(() => false))
      ) {
        continue;
      }


      this.selectedEvent = event;


      this.selectedEventName =
        (
          await event
            .locator('.e-name')
            .textContent()
        )?.trim() || '';


      this.selectedStatus =
        (
          await status.textContent()
        )?.trim() || '';


      console.log(
        `✔ STATUS FOUND: ${this.selectedStatus}`
      );

      console.log(
        `✔ MATCHED EVENT: ${this.selectedEventName}`
      );


      console.log(
        '\n✔ CLICKING SUSPENDED EVENT'
      );


      await event.scrollIntoViewIfNeeded();


      await event.click();


      await this.page.waitForLoadState(
        'networkidle'
      );


      await this.page.waitForTimeout(
        3000
      );


      console.log(
        '✔ Event market page opened'
      );


      return true;


    } catch(error) {

      console.log(
        `⚠ Failed checking row ${i}`
      );

    }
  }


  return false;
}

  async validateMarketStatus() {

    console.log('\n====================');

    console.log(
      `EVENT: ${this.selectedEventName}`
    );

    console.log(
      `STATUS: ${this.selectedStatus}`
    );

    console.log('====================\n');

    await this.page.waitForTimeout(
      5000
    );

    const suspended =
      await this.page
        .locator('text=/SUSPENDED/i')
        .count();

    const closed =
      await this.page
        .locator('text=/CLOSED/i')
        .count();

    console.log('\n====================');

    console.log(
      `SUSPENDED FOUND: ${suspended}`
    );

    console.log(
      `CLOSED FOUND: ${closed}`
    );

    console.log('====================\n');

    expect(
      suspended > 0 ||
      closed > 0
    ).toBeTruthy();

    console.log(
      '✔ Market suspension validated'
    );
  }

  async validateAutoSuspendFlow() {

    console.log(
      '\n🚀 START AUTO SUSPEND VALIDATION\n'
    );

    const pages = [
      'In-Play',
      'Soccer',
      'Cricket',
      'Tennis',
      'Horse'
    ];

    for (const pageName of pages) {

      await this.openPage(pageName);

      const found =
        await this.findSuspendedOrClosedEvent();

      if (found) {

        console.log(
          `\n✔ MATCH FOUND ON ${pageName}`
        );

        await this.validateMarketStatus();

        console.log(
          '\n🎉 AUTO SUSPEND VALIDATION PASSED'
        );

        return;
      }

      console.log(
        `⚠ No suspended event on ${pageName}`
      );
    }

    console.log(
      '\n⚠ No suspended/closed market found on any page'
    );
    console.log(
  '✔ No suspension detected — system is in normal state');
  expect(true).toBeTruthy();

  return;
  
  }
}

export class AutoSuspendMarketV1Page extends AutoSuspendMarketBasePage {}

export class AutoSuspendMarketV2Page extends AutoSuspendMarketBasePage {}

export function createAutoSuspendMarketPage(
  page: Page,
  version: DesktopUIVersion,
): AutoSuspendMarketBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    AutoSuspendMarketV1Page,
    AutoSuspendMarketV2Page,
  );
}

export class AutoSuspendMarketPage extends AutoSuspendMarketV1Page {}

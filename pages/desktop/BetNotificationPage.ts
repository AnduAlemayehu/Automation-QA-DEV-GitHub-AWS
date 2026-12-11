import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class BetNotificationBasePage {

  protected page: Page;

  protected betSlip: Locator;
  protected notification: Locator;
    protected notificationSuccess: Locator;

  constructor(page: Page) {

    this.page = page;

    this.betSlip =
      page.locator('.open-bets-wrapper');

    this.notification =
      page.locator('simple-snack-bar');
      this.notificationSuccess = page.getByText('Placement Successful');
  }

  async verfypageLoaded() {

    await expect(
      this.page.getByRole('link', {
        name: 'In-Play',
        exact: true
      })
    ).toBeVisible({ timeout: 10000 });

  }

  async getNotificationMessage() {

    await this.notification.waitFor({
      timeout: 7000
    });

    return (
      (await this.notification.textContent()) || ''
    ).trim();
  }

  async placeBetAndCaptureNotification() {

    const odds =
      this.page.locator('a.value-cell.bg-back').first();

    await odds.click();

    const stakeInput =
      this.page.getByRole('textbox', {
        name: 'stake'
      });

    await stakeInput.fill('100');

    await this.page
      .getByRole('button', { name: 'Place Bet' })
      .click();

    
    await this.notificationSuccess.waitFor({
      timeout: 7000
    });

    return (
      (await this.notificationSuccess.textContent()) || ''
    ).trim();
  }

  async updateBetAndCaptureNotification() {

    const stakeInput =
      this.page.getByRole('textbox').nth(2);

    await stakeInput.fill('100');

    await this.page
      .getByRole('button', { name: 'Update' })
      .nth(1)
      .click();

     await this.getNotificationMessage();
  }

  async cancelBetAndCaptureNotification() {

    await this.page
      .getByRole('button', { name: 'Cancel' })
      .nth(3)
      .click();

    return await this.getNotificationMessage();
  }

}

export class BetNotificationV1Page extends BetNotificationBasePage {}

export class BetNotificationV2Page extends BetNotificationBasePage {}

export function createBetNotificationPage(
  page: Page,
  version: DesktopUIVersion,
): BetNotificationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetNotificationV1Page,
    BetNotificationV2Page,
  );
}

export class BetNotificationPage extends BetNotificationV1Page {}

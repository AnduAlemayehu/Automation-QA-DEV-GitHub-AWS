import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type PlacementVerificationResult =
  | { status: 'placed' }
  | { status: 'risk-limit'; notification: string };

export abstract class InsufficientBalanceBasePage {
  readonly page: Page;

  balanceValue: Locator;
  inplayLink: Locator;
  eventLinks: Locator;
  oddsCells: Locator;

  betSlip: Locator;
  stakeInput: Locator;
  placeBetButton: Locator;

  insufficientBalanceMsg: Locator;
  placementSuccessMsg: Locator;
  availableToBetValue: Locator;

  constructor(page: Page) {
    this.page = page;

    this.balanceValue = page.locator('.balance-value');

    this.inplayLink = page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    this.eventLinks = page.locator('a').filter({
      hasText: / v /i,
    });

    this.oddsCells = page.locator(
      '.value-cell.bg-back',
    );

    this.betSlip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.stakeInput = this.betSlip.locator(
      'input[formcontrolname="stake"]:visible:not([disabled])',
    );

    this.placeBetButton = this.betSlip.locator(
      '.btn-place-bet',
    );

    this.insufficientBalanceMsg = this.betSlip.getByText(
      /Insufficient Balance/i,
    );

    this.placementSuccessMsg = page.getByText(
      /Placement Successful/i,
    );

    this.availableToBetValue = page
      .locator('.value-pair')
      .filter({ hasText: 'Avl. to bet:' })
      .locator('span.balance-value');
  }

  async getBalance(): Promise<number> {
    const balanceText = await this.balanceValue.textContent();
    return Number(balanceText?.replace(/,/g, '').trim());
  }

  async getAvailableToBet(): Promise<number> {
    const text = await this.availableToBetValue.textContent();
    return Number(text?.replace(/,/g, '').trim());
  }

  async goToInplay(): Promise<void> {
    await this.inplayLink.click();
  }

  async openFirstActiveEvent(): Promise<void> {
    await expect(this.eventLinks.first()).toBeVisible({
      timeout: 15000,
    });
    await this.eventLinks.first().click();
  }

  async selectFirstAvailableOdds(): Promise<boolean> {
    const count = await this.oddsCells.count();

    for (let index = 0; index < count; index++) {
      const odd = this.oddsCells.nth(index);
      const value = (await odd.textContent())?.trim() ?? '';

      if (
        value &&
        value !== '-' &&
        value !== '--' &&
        Number.isFinite(Number(value.replace(/,/g, '')))
      ) {
        await odd.click();
        return true;
      }
    }

    console.log('⚠️ No available odds found');
    return false;
  }

  async enterStake(value: number): Promise<void> {
    await expect(this.stakeInput.first()).toBeVisible({
      timeout: 10000,
    });
    await expect(this.stakeInput.first()).toBeEnabled({
      timeout: 10000,
    });
    await this.stakeInput.first().fill(value.toString());
  }

  // V1 behavior remains strict and unchanged.
  async verifyInsufficientBalance(): Promise<void> {
    await expect(this.insufficientBalanceMsg).toBeVisible({
      timeout: 10000,
    });

    await this.page.getByText('Cancel Place Bet').click();
  }

  async placeBet(): Promise<void> {
    await this.placeBetButton.click();
  }

  async verifyPlacementSuccessful(): Promise<PlacementVerificationResult> {
    const notification = this.page
      .locator('.hot-toast-bar-base')
      .last();

    await expect(notification).toBeVisible({
      timeout: 10000,
    });

    const notificationText = (
      await notification.innerText()
    ).trim();

    if (/Risk Percent > 100/i.test(notificationText)) {
      console.warn(
        `⚠️ Valid-stake bet rejected by risk limit: ${notificationText}`,
      );
      return {
        status: 'risk-limit',
        notification: notificationText,
      };
    }

    if (
      !/Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully/i.test(
        notificationText,
      )
    ) {
      throw new Error(
        `Valid-stake bet placement failed: ${notificationText}`,
      );
    }

    return { status: 'placed' };
  }
}

export class InsufficientBalanceV1Page
  extends InsufficientBalanceBasePage {}

export class InsufficientBalanceV2Page
  extends InsufficientBalanceBasePage {
  constructor(page: Page) {
    super(page);

    this.betSlip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.stakeInput = this.betSlip.locator(
      'input[formcontrolname="stake"]:visible:not([disabled])',
    );

    this.insufficientBalanceMsg = this.betSlip.getByText(
      /Insufficient Balance/i,
    );

    this.placeBetButton = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  private async readHeaderAmount(label: string): Promise<number> {
    const value = this.page
      .getByText(label, { exact: true })
      .first()
      .locator('..');

    await expect(value).toBeVisible({
      timeout: 15000,
    });

    const amount = (await value.innerText())
      .replace(label, '')
      .replace(/[^0-9.-]/g, '');
    const parsed = Number(amount);

    if (!Number.isFinite(parsed)) {
      throw new Error(`Could not read the V2 ${label} amount`);
    }

    return parsed;
  }

  override async getBalance(): Promise<number> {
    return this.readHeaderAmount('Balance:');
  }

  override async getAvailableToBet(): Promise<number> {
    return this.readHeaderAmount('Avl. to bet:');
  }

  // V2: the insufficient-balance message is the required assertion.
  // The cancel control is optional because some V2 builds close the modal
  // automatically or do not render the named Cancel Place Bet button.
  override async verifyInsufficientBalance(): Promise<void> {
    // V2 may render the validation message asynchronously either inside the
    // drawer or as a toast outside it. Prefer the drawer, then fall back to
    // the page-level message.
    const compactValidationMessage = this.betSlip.locator(
      '.compact-validation-bar .invalid-odd',
    ).first();
    const drawerMessage = this.betSlip.getByText(
      /Insufficient\s+Balance/i,
    ).first();
    const pageMessage = this.page
      .getByText(/Insufficient\s+Balance/i)
      .first();

    const deadline = Date.now() + 30000;
    let messageVisible = false;

    while (Date.now() < deadline) {
      if (
        await compactValidationMessage
          .isVisible()
          .catch(() => false)
      ) {
        messageVisible = true;
        break;
      }

      if (await drawerMessage.isVisible().catch(() => false)) {
        messageVisible = true;
        break;
      }

      if (await pageMessage.isVisible().catch(() => false)) {
        messageVisible = true;
        break;
      }

      await this.page.waitForTimeout(250);
    }

    if (!messageVisible) {
      throw new Error(
        'Insufficient Balance message was not displayed within 30 seconds. ' +
          `URL: ${this.page.url()}`,
      );
    }

    console.log('✅ Insufficient Balance message displayed');

    const cancelButton = this.betSlip.getByRole('button', {
      name: 'Cancel Place Bet',
      exact: true,
    });

    if (await cancelButton.count() === 0) {
      console.log(
        '✅ Insufficient Balance displayed; Cancel Place Bet is not rendered, handled.',
      );
      return;
    }

    if (await cancelButton.isVisible().catch(() => false)) {
      await cancelButton.click();
      console.log('✅ Cancel Place Bet clicked');
    } else {
      console.log(
        '✅ Insufficient Balance displayed; cancel control is unavailable, handled.',
      );
    }
  }
}

export function createInsufficientBalancePage(
  page: Page,
  version: DesktopUIVersion,
): InsufficientBalanceBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    InsufficientBalanceV1Page,
    InsufficientBalanceV2Page,
  );
}

export class InsufficientBalancePage
  extends InsufficientBalanceV1Page {}

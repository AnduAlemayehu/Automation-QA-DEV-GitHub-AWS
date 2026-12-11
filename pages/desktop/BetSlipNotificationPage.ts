import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class BetSlipNotificationBasePage {
  readonly page: Page;
  betslip: Locator;
  protected placeBetBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.betslip = page.locator('.open-bets-wrapper');
    this.placeBetBtn = page.locator('.btn-place-bet');
  }

  async verfypageLoaded(): Promise<void> {
    await expect(
      this.page
        .locator('app-header-navigation')
        .getByRole('link', {
          name: 'In-Play',
          exact: true,
        }),
    ).toBeVisible({ timeout: 15000 });
  }

  async clickInplay(): Promise<void> {
    const inplay = this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    console.log('🎯 Opening In-Play Page');

    await inplay.click();
    await this.page.waitForURL(/content:in-play/);
  }

  async getNotification(): Promise<string> {
    const toast = this.page.locator('.hot-toast-bar-base');

    await expect(toast.last()).toBeVisible({
      timeout: 15000,
    });

    const text = (await toast.last().innerText()).trim();

    console.log(`📢 Toast Received: ${text}`);

    return text;
  }

  /** V2 only: V1 behavior remains unchanged. */
  protected handlesV2PlacementValidation(): boolean {
    return false;
  }

  protected async getPlacementValidationText(): Promise<string> {
    const messages = await this.page
      .locator(
        'form#placementForm:visible .compact-validation-bar:visible, ' +
          'form#placementForm:visible .invalid-odd:visible',
      )
      .allTextContents()
      .catch(() => [] as string[]);

    return messages.join(' ').replace(/\s+/g, ' ').trim();
  }

  protected async getMinimumStake(): Promise<number | null> {
    const text = await this.getPlacementValidationText();
    const match = text.match(
      /stake\s+must\s+be\s+at\s+least\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
    );

    if (!match) return null;

    const minimum = Number(match[1].replace(/,/g, ''));
    return Number.isFinite(minimum) ? minimum : null;
  }

  protected async expectedV2PlacementEdgeCase(
    requestedStake: number,
  ): Promise<string | null> {
    if (!this.handlesV2PlacementValidation()) return null;

    const validation = await this.getPlacementValidationText();
    const minimum = await this.getMinimumStake();

    if (minimum !== null && requestedStake < minimum) {
      const message =
        `EXPECTED_EDGE_CASE: Stake ${requestedStake} is below ` +
        `the market minimum ${minimum}`;
      console.warn(`⚠️ ${message}`);
      return message;
    }

    if (/insufficient\s+balance/i.test(validation)) {
      const message = `EXPECTED_EDGE_CASE: ${validation}`;
      console.warn(`⚠️ ${message}`);
      return message;
    }

    return null;
  }

  protected async selectValidMarket(
    maxOdds = Number.POSITIVE_INFINITY,
  ): Promise<void> {
    const maxAttempts = 30;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      console.log(
        `🔍 Searching Market (${attempt}/${maxAttempts})`,
      );

      await this.clickInplay();

      const rows = this.page.locator(
        'tr[app-h-row], tr:has(a.event)',
      );
      const totalRows = await rows.count();

      if (!totalRows) {
        continue;
      }

      const row = rows.nth(
        Math.floor(Math.random() * totalRows),
      );

      try {
        const suspended = await row
          .locator(
            'app-overlay[ng-reflect-text="Suspended"]',
          )
          .count();

        if (suspended) {
          continue;
        }

        const closed = await row
          .locator(
            'app-overlay[ng-reflect-text="Closed"]',
          )
          .count();

        if (closed) {
          continue;
        }

        const backCell = row
          .locator('.value-cell.bg-back')
          .first();

        if (!(await backCell.isVisible())) {
          continue;
        }

        const oddsText =
          (
            await backCell
              .locator('.value-price')
              .textContent()
          )?.trim() || '';

        const odds = Number(oddsText);

        if (
          !oddsText ||
          oddsText === '-' ||
          Number.isNaN(odds) ||
          odds <= 1 ||
          odds > maxOdds
        ) {
          continue;
        }

        await backCell.scrollIntoViewIfNeeded();
        await backCell.click();

        await expect(this.betslip).toBeVisible({
          timeout: 5000,
        });

        const stakeInput = this.page
          .locator('input[formcontrolname="stake"]')
          .last();

        await expect(stakeInput).toBeVisible({
          timeout: 5000,
        });

        const stakeDeadline = Date.now() + 3000;

        while (
          Date.now() < stakeDeadline &&
          !(await stakeInput.isEnabled())
        ) {
          await this.page.waitForTimeout(100);
        }

        if (!(await stakeInput.isEnabled())) {
          console.log(
            '⚠️ Market does not accept stakes; trying another market',
          );

          await this.page.reload();
          await this.verfypageLoaded();
          continue;
        }

        console.log(`✅ Market Selected @ ${odds}`);
        return;
      } catch {
        console.log('⚠️ Market changed while selecting');
      }
    }

    throw new Error('No valid market found');
  }

  async placeMatchedBet(): Promise<string> {
    await this.selectValidMarket();

    const stakeInput = this.page
      .locator('input[formcontrolname="stake"]')
      .last();

    const requestedStake = 100;
    await stakeInput.fill(String(requestedStake));

    const expectedEdgeCase =
      await this.expectedV2PlacementEdgeCase(requestedStake);

    if (expectedEdgeCase) {
      return expectedEdgeCase;
    }

    const submitButton = this.placeBetBtn.last();
    await expect(submitButton).toBeEnabled({ timeout: 10000 });
    await submitButton.click();

    return await this.getNotification();
  }

  async placeUnmatchedBet(): Promise<string> {
    const toast = this.page.locator('.hot-toast-bar-base');

    if ((await toast.count()) > 0) {
      await toast.last()
        .waitFor({
          state: 'hidden',
          timeout: 15000,
        })
        .catch(() => {});
    }

    await this.selectValidMarket(3);

    const oddsInput = this.page
      .locator('input[formcontrolname="price"]')
      .last();

    await expect(oddsInput).toBeVisible({
      timeout: 15000,
    });

    const currentOdds = parseFloat(
      await oddsInput.inputValue(),
    );

    const unmatchedOdds = (currentOdds + 1).toFixed(2);

    console.log(
      `📈 Odds ${currentOdds} -> ${unmatchedOdds}`,
    );

    await oddsInput.fill(unmatchedOdds);

    const stakeInput = this.page
      .locator('input[formcontrolname="stake"]')
      .last();

    const requestedStake = 100;
    await stakeInput.fill(String(requestedStake));

    const expectedEdgeCase =
      await this.expectedV2PlacementEdgeCase(requestedStake);

    if (expectedEdgeCase) {
      return expectedEdgeCase;
    }

    const submitButton = this.placeBetBtn.last();
    await expect(submitButton).toBeEnabled({ timeout: 10000 });
    await submitButton.click();

    return await this.getNotification();
  }

  async keepBetUpdate(): Promise<string> {
    const toast = this.page.locator('.hot-toast-bar-base');

    if ((await toast.count()) > 0) {
      await toast.last()
        .waitFor({
          state: 'hidden',
          timeout: 15000,
        })
        .catch(() => {});
    }

    const unmatchedForm = this.page
      .locator('app-ub-update-form')
      .last();

    await unmatchedForm.scrollIntoViewIfNeeded();
    await unmatchedForm.getByText('Keep').click();

    const updateBtn = unmatchedForm.locator(
      'button[type="submit"]',
    );

    await expect(updateBtn).toBeEnabled({
      timeout: 10000,
    });

    await this.page.waitForTimeout(2000);
    await updateBtn.click();

    return await this.getNotification();
  }

  // V1 implementation is preserved unchanged.
  async cancelBets(): Promise<string> {
    const cancelBtn = this.page
      .locator('button.cancel-button')
      .last();

    await expect(cancelBtn).toBeVisible({
      timeout: 15000,
    });

    await expect(cancelBtn).toBeEnabled({
      timeout: 15000,
    });

    await cancelBtn.click();

    return await this.getNotification();
  }
}

export class BetSlipNotificationV1Page
  extends BetSlipNotificationBasePage {}

export class BetSlipNotificationV2Page
  extends BetSlipNotificationBasePage {
  override handlesV2PlacementValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  override async getNotification(): Promise<string> {
    const notification = this.page
      .locator(
        '.hot-toast-bar-base, simple-snack-bar, mat-snack-bar-container',
      )
      .last();

    await expect(notification).toBeVisible({
      timeout: 15000,
    });

    return (await notification.innerText()).trim();
  }

  private async waitForNewCancellationNotification(
    previousNotification: string,
  ): Promise<string> {
    const notifications = this.page.locator(
      '.hot-toast-bar-base, simple-snack-bar, mat-snack-bar-container',
    );

    await expect
      .poll(
        async () => {
          const count = await notifications.count();

          if (count === 0) {
            return '';
          }

          return (await notifications.last().innerText()).trim();
        },
        {
          timeout: 15000,
          intervals: [100, 250, 500],
          message:
            'Waiting for a new bet-cancellation notification',
        },
      )
      .toMatch(/cancellation\s+submitted|bet\s+cancelled|bet\s+canceled/i);

    const currentNotification = (
      await notifications.last().innerText()
    ).trim();

    if (currentNotification === previousNotification) {
      throw new Error(
        `The cancellation flow returned the previous notification: ` +
          `"${currentNotification}"`,
      );
    }

    return currentNotification;
  }

  // V2-only override. The V2 DOM uses button.cancel-btn.
  override async cancelBets(): Promise<string> {
    const existingNotifications = this.page.locator(
      '.hot-toast-bar-base, simple-snack-bar, mat-snack-bar-container',
    );

    const previousNotification =
      (await existingNotifications.count()) > 0
        ? (await existingNotifications.last().innerText()).trim()
        : '';

    const cancelBtn = this.page
      .locator(
        'form.compact-placement-manager:visible button.cancel-btn',
      )
      .last();

    await expect(cancelBtn).toBeVisible({
      timeout: 15000,
    });

    await expect(cancelBtn).toBeEnabled({
      timeout: 15000,
    });

    await cancelBtn.click();

    return await this.waitForNewCancellationNotification(
      previousNotification,
    );
  }
}

export function createBetSlipNotificationPage(
  page: Page,
  version: DesktopUIVersion,
): BetSlipNotificationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetSlipNotificationV1Page,
    BetSlipNotificationV2Page,
  );
}

export class BetSlipNotificationPage
  extends BetSlipNotificationV1Page {}

import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type BetPlacementStatus =
  | 'SUCCESS'
  | 'ERROR'
  | 'RISK_LIMIT'
  | 'SUBMIT_DISABLED';

export abstract class DesktopInPlayBasePage {
  readonly page: Page;
  odds: Locator;
  matchLinks: Locator;
  stakeInput: Locator;
  placeBetBtn: Locator;
  successToast: Locator;
  errorToast: Locator;
  betSlip: Locator;

  constructor(page: Page) {
    this.page = page;

    this.odds = page
      .locator('tr.market-runner-row')
      .first()
      .locator('td')
      .nth(3);
    this.matchLinks = page.locator('tr td:first-child a');
    this.stakeInput = page.getByRole('textbox', {
      name: /stake/i,
    });
    this.placeBetBtn = page.getByRole('button', {
      name: /place bet/i,
    });
    this.successToast = page.locator('text=Bet placed');
    this.errorToast = page.locator(
      'text=/error|failed|rejected|suspended/i',
    );
    this.betSlip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );
  }

  async openInPlayEvent(): Promise<void> {
    await this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      })
      .click();

    await expect(this.matchLinks.first()).toBeVisible({
      timeout: 15000,
    });

    await this.matchLinks.first().click();
    console.log('Desktop event clicked');

    const name = await this.page
      .locator('tr.market-runner-row td')
      .first()
      .innerText();

    console.log(name.trim());
  }

  async getOddsData(): Promise<{
    value: string;
    time: string;
  }> {
    const value = (
      await this.odds.first().innerText()
    )
      .replace('\n', '')
      .trim();

    const now = new Date();
    const time = `${now.toTimeString().split(' ')[0]}:${now.getMilliseconds()}`;

    return { value, time };
  }

  async clickOdds(): Promise<boolean> {
    await this.odds.first().click();
    return true;
  }

  async placeBetOnce(
    stake: string,
  ): Promise<BetPlacementStatus> {
    console.log(`📝 Entering stake: ${stake}`);

    const toast = this.page
      .locator('.hot-toast-bar-base')
      .last();

    if (await toast.isVisible().catch(() => false)) {
      await toast
        .waitFor({
          state: 'hidden',
          timeout: 15000,
        })
        .catch(() => {});
    }

    await this.stakeInput.fill(stake);
    await this.placeBetBtn.click();

    await expect(toast).toBeVisible({ timeout: 15000 });
    const notification = (await toast.innerText()).trim();

    if (/Risk Percent > 100/i.test(notification)) {
      console.warn(
        `⚠️ Bet placement rejected by risk limit: ${notification}`,
      );
      return 'RISK_LIMIT';
    }

    if (/Placement Successful/i.test(notification)) {
      console.log('✅ Bet SUCCESS (Toast)');
      return 'SUCCESS';
    }

    console.error(`❌ Bet placement rejected: ${notification}`);
    return 'ERROR';
  }

  async getErrorMessage(): Promise<string> {
    return (
      (await this.errorToast.first().textContent().catch(() => null)) ??
      'Unknown error'
    );
  }

  async waitForBetSlip(): Promise<void> {
    await expect(this.betSlip).toBeVisible({
      timeout: 10000,
    });
  }

  async getBetSlipValues(): Promise<{
    eventName: string;
    marketRunner: string;
    oddsValue: string;
    stakeValue: string;
    marketName: string;
    betId: string;
  }> {
    const panel = this.page
      .locator(
        'mat-drawer-container.mat-drawer-container.main-wrapper mat-drawer',
      )
      .nth(1);

    await panel.waitFor({ timeout: 10000 });

    const eventName = await this.page
      .locator('.event-td-header')
      .first()
      .innerText();
    const marketRunner = await this.page
      .locator('span.runner')
      .first()
      .innerText();
    const oddsValue = await this.page
      .locator('span.price.text-center')
      .first()
      .innerText();
    const stakeValue = await this.page
      .locator('span.stake.text-center')
      .first()
      .innerText();

    await this.page.locator('span.runner').first().click();

    const marketName = await this.page
      .locator('span.market-name')
      .first()
      .innerText()
      .catch(() => '');
    const betId = await this.page
      .locator('div.bet-details')
      .locator('b')
      .nth(0)
      .textContent()
      .catch(() => '');

    return {
      eventName: eventName.trim(),
      marketRunner: marketRunner.trim(),
      oddsValue: oddsValue.trim(),
      stakeValue: stakeValue.trim(),
      marketName: marketName.trim(),
      betId: betId ?? '',
    };
  }
}

export class DesktopInPlayV1Page extends DesktopInPlayBasePage {}

export class DesktopInPlayV2Page extends DesktopInPlayBasePage {
  constructor(page: Page) {
    super(page);

    this.matchLinks = page.locator('a.event');
    this.odds = page.locator('a.value-cell.bg-back').first();
    this.betSlip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );
    this.stakeInput = page.locator(
      'mat-drawer.bet-slip-wrapper input[formcontrolname="stake"]',
    ).last();
    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  private isValidOddsText(value: string): boolean {
    const normalized = value.trim();
    const numericValue = Number(normalized);

    return (
      normalized.length > 0 &&
      normalized !== '-' &&
      Number.isFinite(numericValue) &&
      numericValue > 1
    );
  }

  private async cancelCurrentSelection(): Promise<void> {
    const cancelButton = this.betSlip
      .getByRole('button', { name: /cancel/i })
      .last();

    if (await cancelButton.isVisible().catch(() => false)) {
      await cancelButton.click();
      await this.page.waitForTimeout(300);
    }
  }

  // V2-only: do not select an odds cell whose stake input remains disabled.
  override async clickOdds(): Promise<boolean> {
    // Suspended rows contain a visible odds anchor, but the overlay captures
    // pointer events. Exclude those rows before trying to click any odds.
    const activeRows = this.page
      .locator('tr.market-runner-row:visible')
      .filter({
        hasNotText: /Suspended|Closed/i,
      })
      .filter({
        hasNot: this.page.locator(
          'app-overlay, .compact-overlay-cell',
        ),
      });

    const oddsCells = activeRows.locator(
      'a.value-cell.bg-back:visible',
    );
    const oddsCount = await oddsCells.count();

    for (let index = 0; index < oddsCount; index++) {
      const oddsCell = oddsCells.nth(index);
      const oddsText = (
        await oddsCell.locator('.value-price').innerText()
      ).trim();

      if (!this.isValidOddsText(oddsText)) {
        continue;
      }

      await oddsCell.click();

      const stake = this.page.locator(
        'mat-drawer.bet-slip-wrapper input[formcontrolname="stake"]:visible',
      ).last();

      try {
        await expect(stake).toBeVisible({
          timeout: 5000,
        });
        await expect(stake).toBeEnabled({
          timeout: 5000,
        });

        this.stakeInput = stake;
        console.log(`✅ Usable V2 odds selected @ ${oddsText}`);
        return true;
      } catch {
        console.log(
          `⚠️ V2 odds @ ${oddsText} has a disabled stake field; trying another`,
        );
        await this.cancelCurrentSelection();
      }
    }

    console.log(
      '⚠️ No active V2 odds with an enabled stake input were found. ' +
        'The event is unavailable or suspended; handling as a skipped placement.',
    );

    return false;
  }

  // V2-only: wait for an editable stake before filling it and accept
  // matched or unmatched placement success notifications.
  override async placeBetOnce(
    stake: string,
  ): Promise<BetPlacementStatus> {
    console.log(`📝 Entering V2 stake: ${stake}`);

    const visibleStake = this.page.locator(
      'mat-drawer.bet-slip-wrapper input[formcontrolname="stake"]:visible',
    ).last();

    await expect(visibleStake).toBeVisible({
      timeout: 10000,
    });
    await expect(visibleStake).toBeEnabled({
      timeout: 10000,
    });

    await visibleStake.fill(stake);

    const submitButton = this.page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });

    const submitEnabled = await submitButton
      .isEnabled({ timeout: 10000 })
      .catch(() => false);

    if (!submitEnabled) {
      console.warn(
        '⚠️ V2 Submit remained disabled due to market, stake, balance, ' +
        'or validation state. Treating as an expected unavailable edge case.',
      );
      return 'SUBMIT_DISABLED';
    }

    await submitButton.click();

    const notification = this.page
      .locator('.hot-toast-bar-base')
      .last();

    await expect(notification).toBeVisible({
      timeout: 15000,
    });

    const notificationText = (
      await notification.innerText()
    ).trim();

    if (/Risk Percent > 100/i.test(notificationText)) {
      console.warn(
        `⚠️ Bet placement rejected by risk limit: ${notificationText}`,
      );
      return 'RISK_LIMIT';
    }

    const placementSucceeded =
      /Placement\s+Successful/i.test(notificationText) ||
      /Unmatched\s+Bet\s+Placed/i.test(notificationText) ||
      /Bet\s+Placed\s+Successfully/i.test(notificationText) ||
      /Bet\s+Submitted\s+Successfully/i.test(notificationText);

    if (placementSucceeded) {
      console.log(
        `✅ V2 bet SUCCESS: ${notificationText}`,
      );
      return 'SUCCESS';
    }

    console.error(
      `❌ V2 bet placement rejected: ${notificationText}`,
    );
    return 'ERROR';
  }

  override async getBetSlipValues() {
    const betSlip = this.page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    await expect(betSlip).toBeVisible({
      timeout: 10000,
    });

    const eventName = await betSlip
      .locator('.event-td-header')
      .first()
      .innerText();
    const marketRunner = await betSlip
      .locator('span.runner, .runner .name')
      .first()
      .innerText();
    const oddsElement = betSlip
      .locator(
        'span.price.text-center, input[formcontrolname="price"]',
      )
      .first();
    const oddsValue = await oddsElement.evaluate((element) =>
      element instanceof HTMLInputElement
        ? element.value
        : element.textContent ?? '',
    );
    const stakeValue = await betSlip
      .locator('input[formcontrolname="stake"]')
      .first()
      .inputValue();
    const marketName = await betSlip
      .locator('span.market-name')
      .first()
      .textContent()
      .catch(() => '');
    const betId = await betSlip
      .locator('div.bet-details b')
      .first()
      .textContent()
      .catch(() => '');

    return {
      eventName: eventName.trim(),
      marketRunner: marketRunner.trim(),
      oddsValue: oddsValue.trim(),
      stakeValue: stakeValue.trim(),
      marketName: (marketName ?? '').trim(),
      betId: betId ?? '',
    };
  }
}

export function createDesktopInPlayPage(
  page: Page,
  version: DesktopUIVersion,
): DesktopInPlayBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    DesktopInPlayV1Page,
    DesktopInPlayV2Page,
  );
}

export class DesktopInPlayPage extends DesktopInPlayV1Page {}

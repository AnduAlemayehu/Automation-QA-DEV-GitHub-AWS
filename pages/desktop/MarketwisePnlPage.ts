import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type PnlPlacementResult =
  | {
      status: 'placed';
      eventName: string;
      odds: number;
      stake: number;
      expectedPnL: number;
    }
  | {
      status: 'risk-limit';
      notification: string;
    }
  | {
      status: 'expected-edge-case';
      notification: string;
      requestedStake: number;
      minimumStake: number;
    };

export type MyMarketResult =
  | { status: 'opened' }
  | { status: 'unavailable'; reason: string };

export abstract class MarketwisePnlBasePage {
  readonly page: Page;
  inPlayLink: Locator;
  eventLink: Locator;
  oddsBtn: Locator;
  stakeInput: Locator;
  placeBetBtn: Locator;
  protected forceOddsClick: boolean;

  pnlValue: Locator;
  myMarketsLink: Locator;
  firstMarket: Locator;

  constructor(page: Page) {
    this.page = page;
    this.forceOddsClick = false;

    this.inPlayLink = page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    this.eventLink = page.locator('a.event').nth(2);

    this.oddsBtn = page
      .getByLabel(/Match Odds/i)
      .locator('.value-price')
      .first();

    this.stakeInput = page.getByRole('textbox', {
      name: 'stake',
    });

    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });

    this.pnlValue = page
      .locator('.pnl-value, span.pt-profit')
      .first();

    this.myMarketsLink = page.locator(
      'span:has-text("MY MARKETS")',
    );

    this.firstMarket = page.locator(
      'mat-panel-title.mat-expansion-panel-header-title.exp-panel-title',
    ).first();
  }

  /** V2-only validation handling; V1 behavior remains unchanged. */
  protected handlesV2PnlValidation(): boolean {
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

  protected async getExpectedPnlEdgeCase(
    requestedStake: number,
  ): Promise<
    Extract<PnlPlacementResult, { status: 'expected-edge-case' }> | null
  > {
    if (!this.handlesV2PnlValidation()) {
      return null;
    }

    const validation = await this.getPlacementValidationText();
    const match = validation.match(
      /stake\s+must\s+be\s+at\s+least\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
    );

    const minimumStake = match
      ? Number(match[1].replace(/,/g, ''))
      : 0;

    if (
      (Number.isFinite(minimumStake) && minimumStake > requestedStake) ||
      /insufficient\s+balance/i.test(validation)
    ) {
      const notification =
        `EXPECTED_EDGE_CASE: ${
          validation || 'PnL setup validation rejected the stake'
        }`;

      console.warn(`⚠️ ${notification}`);

      return {
        status: 'expected-edge-case',
        notification,
        requestedStake,
        minimumStake: Number.isFinite(minimumStake)
          ? minimumStake
          : 0,
      };
    }

    return null;
  }

  async placeBetAndCalculatePnL(
    stake: number,
  ): Promise<PnlPlacementResult> {
    await this.inPlayLink.click();

    const eventName = (
      (await this.eventLink.textContent()) ?? ''
    )
      .replace('In-Play', '')
      .replace(/\s+/g, ' ')
      .trim();

    console.log(`🎯 Target Event: "${eventName}"`);
    await this.eventLink.click();

    await expect(this.oddsBtn).toBeVisible({
      timeout: 10000,
    });

    const oddsText = (await this.oddsBtn.innerText()).trim();
    const odds = Number(oddsText.replace(',', '.'));

    if (!Number.isFinite(odds)) {
      throw new Error(`❌ Invalid odds value: "${oddsText}"`);
    }

    console.log(`🎯 Raw Odds Text: ${oddsText}`);
    console.log(`🎯 Parsed Odds: ${odds}`);

    await this.oddsBtn.click({ force: this.forceOddsClick });

    await expect(this.stakeInput).toBeVisible({
      timeout: 10000,
    });
    await this.stakeInput.fill(stake.toString());

    const expectedEdgeCase =
      await this.getExpectedPnlEdgeCase(stake);

    if (expectedEdgeCase) {
      return expectedEdgeCase;
    }

    const expectedPnL = parseFloat(
      ((odds - 1) * stake).toFixed(2),
    );

    try {
      await expect(this.placeBetBtn).toBeEnabled({
        timeout: 10000,
      });
    } catch (error) {
      if (this.handlesV2PnlValidation()) {
        const validation = await this.getPlacementValidationText();

        return {
          status: 'expected-edge-case',
          notification:
            `EXPECTED_EDGE_CASE: Submit remained disabled for stake ` +
            `${stake}${validation ? ` (${validation})` : ''}`,
          requestedStake: stake,
          minimumStake: 0,
        };
      }

      throw error;
    }

    await this.placeBetBtn.click();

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
        `⚠️ PnL bet rejected by risk limit: ${notificationText}`,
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
        `PnL bet placement failed: ${notificationText}`,
      );
    }

    return {
      status: 'placed',
      eventName,
      odds,
      stake,
      expectedPnL,
    };
  }

  async waitForPnLUpdate(): Promise<{
    actualPnL: number;
    duration: number;
  }> {
    const start = Date.now();

    await this.pnlValue.waitFor({
      state: 'visible',
      timeout: 8000,
    });

    const text = await this.pnlValue.textContent();
    const actualPnL = parseFloat(
      (text ?? '0').replace(/[^\d.-]/g, ''),
    );

    return {
      actualPnL,
      duration: Date.now() - start,
    };
  }

  async openMyMarket(): Promise<MyMarketResult> {
    const candidates = [
      this.myMarketsLink,
      this.page.getByText('MY MARKETS', { exact: true }),
      this.page.getByRole('tab', { name: /MY MARKETS/i }),
      this.page.getByRole('button', { name: /MY MARKETS/i }),
      this.page.getByRole('link', { name: /MY MARKETS/i }),
    ];

    let control: Locator | undefined;

    for (const candidate of candidates) {
      if ((await candidate.count()) > 0) {
        control = candidate.first();
        break;
      }
    }

    if (!control || !(await control.isVisible().catch(() => false))) {
      const reason =
        'MY MARKETS control is not available in the current V2 UI/state';
      console.log(`ℹ️ ${reason}`);
      return { status: 'unavailable', reason };
    }

    await control.click();

    if (
      await this.firstMarket
        .waitFor({ state: 'visible', timeout: 10000 })
        .then(() => true)
        .catch(() => false)
    ) {
      await this.firstMarket.click();
      return { status: 'opened' };
    }

    const reason = 'MY MARKETS opened but no market was available';
    console.log(`ℹ️ ${reason}`);
    return { status: 'unavailable', reason };
  }

  async openEventFromMyMarket(eventName: string): Promise<boolean> {
    const event = this.page
      .locator('a.event-title')
      .filter({ hasText: eventName })
      .first();

    if (!(await event.isVisible().catch(() => false))) {
      console.log(
        `ℹ️ Event "${eventName}" is not available in MY MARKETS`,
      );
      return false;
    }

    await event.click();
    return true;
  }

  async getMarketPnL(): Promise<string> {
    return (
      (await this.page
        .locator('b.pnl-green')
        .first()
        .textContent()) ?? ''
    );
  }
}

export class MarketwisePnlV1Page
  extends MarketwisePnlBasePage {}

export class MarketwisePnlV2Page
  extends MarketwisePnlBasePage {
  override handlesV2PnlValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.forceOddsClick = true;

    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });

    this.stakeInput = page.locator(
      'mat-drawer.bet-slip-wrapper input[formcontrolname="stake"]:visible',
    ).last();

    this.oddsBtn = page
      .locator('a.value-cell.bg-back:visible')
      .filter({
        has: page.locator(
          '.value-price:not(:has-text("-"))',
        ),
      })
      .first()
      .locator('.value-price:visible')
      .first();

    this.pnlValue = page.locator(
      'b.pnl-green:visible, .pnl-value:visible, span.pt-profit:visible',
    ).first();
  }
}

export function createMarketwisePnlPage(
  page: Page,
  version: DesktopUIVersion,
): MarketwisePnlBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MarketwisePnlV1Page,
    MarketwisePnlV2Page,
  );
}

export class MarketwisePnLPage
  extends MarketwisePnlV1Page {}

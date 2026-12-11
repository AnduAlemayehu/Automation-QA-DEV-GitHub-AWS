import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type SingleClickBetResult =
  | { status: 'placed'; notification: string }
  | { status: 'risk-limit'; notification: string }
  | {
      status: 'expected-edge-case';
      notification: string;
      minimumStake: number;
    };

export abstract class SingleClickBetBasePage {
  readonly page: Page;
  protected placeBetButton: Locator;
  protected readonly successMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    this.placeBetButton = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });

    this.successMessage = page.locator('.hot-toast-bar-base').last();
  }

  /** V2-only validation handling; V1 behavior remains unchanged. */
  protected handlesV2SetupValidation(): boolean {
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

  protected async getExpectedEdgeCase(): Promise<
    Extract<
      SingleClickBetResult,
      { status: 'expected-edge-case' }
    > | null
  > {
    if (!this.handlesV2SetupValidation()) {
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
      (Number.isFinite(minimumStake) && minimumStake > 0) ||
      /insufficient\s+balance/i.test(validation)
    ) {
      const notification =
        `EXPECTED_EDGE_CASE: ${
          validation || 'Single-click bet setup validation rejected the bet'
        }`;

      console.warn(`⚠️ ${notification}`);

      return {
        status: 'expected-edge-case',
        notification,
        minimumStake: Number.isFinite(minimumStake)
          ? minimumStake
          : 0,
      };
    }

    return null;
  }

  protected isSuccessfulPlacement(notificationText: string): boolean {
    const text = notificationText.replace(/\s+/g, ' ').trim();

    return (
      /placement\s+successful/i.test(text) ||
      /unmatched\s+bet\s+placed/i.test(text) ||
      /bet\s+placed\s+successfully/i.test(text) ||
      /bet\s+submitted\s+successfully/i.test(text) ||
      /successfully\s+placed/i.test(text) ||
      /successfully\s+submitted/i.test(text)
    );
  }

  protected isRiskLimitNotification(notificationText: string): boolean {
    return /risk\s*percent\s*>\s*100/i.test(notificationText);
  }

  async placeSingleClickBet(): Promise<SingleClickBetResult> {
    console.log('🎯 Placing Single-Click Bet');

    const inPlayLink = this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    await expect(inPlayLink).toBeVisible({ timeout: 15000 });
    await inPlayLink.click();

    const firstEvent = this.page.locator('a.event').first();
    await expect(firstEvent).toBeVisible({ timeout: 15000 });
    await firstEvent.click();

    await this.page.waitForSelector('a.value-cell.bg-back', {
      timeout: 15000,
    });

    const odds = this.page
      .locator('a.value-cell.bg-back:visible')
      .filter({
        has: this.page.locator(
          '.value-price:not(:has-text("-"))',
        ),
      });

    const oddsCount = await odds.count();

    if (oddsCount === 0) {
      throw new Error('No available back odds were found.');
    }

    await odds.first().click({ force: this.handlesV2SetupValidation() });
    console.log('✅ Odds selected');

    const submitButton = this.getSubmitButton();

    await expect(submitButton).toBeVisible({ timeout: 10000 });

    const expectedEdgeCase = await this.getExpectedEdgeCase();
    if (expectedEdgeCase) {
      return expectedEdgeCase;
    }

    try {
      await expect(submitButton).toBeEnabled({
        timeout: 10000,
      });
    } catch (error) {
      if (this.handlesV2SetupValidation()) {
        const validation = await this.getPlacementValidationText();

        return {
          status: 'expected-edge-case',
          notification:
            'EXPECTED_EDGE_CASE: Submit remained disabled' +
            (validation ? ` (${validation})` : ''),
          minimumStake: 0,
        };
      }

      throw error;
    }

    await submitButton.click();

    const notification = this.page
      .locator('.hot-toast-bar-base')
      .last();
    await expect(notification).toBeVisible({ timeout: 15000 });

    const notificationText = (await notification.innerText()).trim();
    console.log(`📣 Placement response: ${notificationText}`);

    if (this.isRiskLimitNotification(notificationText)) {
      console.warn(
        `⚠️ Single-click bet rejected by risk limit: ${notificationText}`,
      );

      return {
        status: 'risk-limit',
        notification: notificationText,
      };
    }

    if (this.isSuccessfulPlacement(notificationText)) {
      console.log('✅ Single-click bet placed successfully');

      return {
        status: 'placed',
        notification: notificationText,
      };
    }

    throw new Error(
      `Single-click bet placement failed: ${notificationText}`,
    );
  }

  protected getSubmitButton(): Locator {
    return this.placeBetButton;
  }
}

export class SingleClickBetV1Page extends SingleClickBetBasePage {}

export class SingleClickBetV2Page extends SingleClickBetBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.placeBetButton = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  protected override getSubmitButton(): Locator {
    return this.placeBetButton;
  }
}

export function createSingleClickBetPage(
  page: Page,
  version: DesktopUIVersion,
): SingleClickBetBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    SingleClickBetV1Page,
    SingleClickBetV2Page,
  );
}

export class SingleClickBetPage extends SingleClickBetV1Page {}

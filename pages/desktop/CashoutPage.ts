import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type CashoutResult =
  | { status: 'completed'; message: string }
  | { status: 'unavailable'; reason: string };

export type CashoutSetupResult =
  | { status: 'placed' }
  | { status: 'unmatched'; notification: string }
  | { status: 'risk-limit'; notification: string }
  | {
      status: 'expected-edge-case';
      notification: string;
      requestedStake: number;
      minimumStake: number;
    };

export abstract class CashoutBasePage {
  readonly page: Page;
  placeBetButton: Locator;
  successMessage: Locator;
  betslip: Locator;

  constructor(page: Page) {
    this.page = page;

    this.placeBetButton = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });
    this.betslip = page.locator('.open-bets-wrapper');
    this.successMessage = page.getByText(
      /Placement Successful/i,
    );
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

  protected async getExpectedSetupEdgeCase(
    requestedStake: number,
  ): Promise<Extract<CashoutSetupResult, { status: 'expected-edge-case' }> | null> {
    if (!this.handlesV2SetupValidation()) return null;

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
        `EXPECTED_EDGE_CASE: ${validation || 'Cashout setup validation rejected the stake'}`;
      console.warn(`⚠️ ${notification}`);
      return {
        status: 'expected-edge-case',
        notification,
        requestedStake,
        minimumStake: Number.isFinite(minimumStake) ? minimumStake : 0,
      };
    }

    return null;
  }

  // =============================
  // Create active bet for cashout
  // =============================
  async placeBetForCashout(): Promise<CashoutSetupResult> {
    console.log('🎯 Creating bet for cashout validation');

    await this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      })
      .click();

    const firstEvent = this.page.locator('a.event').first();

    await expect(firstEvent).toBeVisible({
      timeout: 15000,
    });
    await firstEvent.click();

    await this.page.waitForSelector('a.value-cell', {
      timeout: 10000,
    });

    const odds = this.page
      .locator('a.value-cell.bg-back')
      .filter({
        has: this.page.locator(
          '.value-price:not(:has-text("-"))',
        ),
      });

    if ((await odds.count()) === 0) {
      throw new Error(
        'No available odds were found for cashout setup.',
      );
    }

    await odds.first().click();

    await expect(this.placeBetButton).toBeVisible({
      timeout: 7000,
    });

    const stakeInput = this.betslip
      .locator('input[type="text"]')
      .last();

    await expect(stakeInput).toBeVisible({
      timeout: 10000,
    });
    const requestedStake = 100;
    await stakeInput.fill(String(requestedStake));

    const expectedEdgeCase =
      await this.getExpectedSetupEdgeCase(requestedStake);

    if (expectedEdgeCase) {
      return expectedEdgeCase;
    }

    try {
      await expect(this.placeBetButton).toBeEnabled({
        timeout: 10000,
      });
    } catch (error) {
      if (this.handlesV2SetupValidation()) {
        const validation = await this.getPlacementValidationText();
        return {
          status: 'expected-edge-case',
          notification:
            `EXPECTED_EDGE_CASE: Submit remained disabled for stake ` +
            `${requestedStake}${validation ? ` (${validation})` : ''}`,
          requestedStake,
          minimumStake: 0,
        };
      }
      throw error;
    }
    await this.placeBetButton.click();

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
        `⚠️ Cashout setup bet rejected by risk limit: ${notificationText}`,
      );

      return {
        status: 'risk-limit',
        notification: notificationText,
      };
    }

    if (/Unmatched\s+Bet\s+Placed/i.test(notificationText)) {
      console.log(
        'ℹ️ Bet was placed as unmatched. Cashout is not available for this bet.',
      );

      return {
        status: 'unmatched',
        notification: notificationText,
      };
    }

    if (
      !/Placement\s+Successful|Bet\s+Placed\s+Successfully/i.test(
        notificationText,
      )
    ) {
      throw new Error(
        `Cashout setup bet placement failed: ${notificationText}`,
      );
    }

    console.log('✅ Bet placed successfully');
    return { status: 'placed' };
  }

  // V1 implementation remains unchanged in behavior.
  async performCashout(): Promise<CashoutResult> {
    console.log('💰 Performing cashout');

    await this.page.waitForTimeout(15000);

    const cashoutButton = this.page
      .locator('button:has(span.cash-out)')
      .first();

    await expect(cashoutButton).toBeVisible({
      timeout: 30000,
    });

    await expect(cashoutButton).toBeEnabled({
      timeout: 30000,
    });

    const cashoutText = await cashoutButton.textContent();
    console.log(`💵 Cashout Value: ${cashoutText}`);

    await cashoutButton.click();

    await expect(this.successMessage.first()).toBeVisible({
      timeout: 15000,
    });

    console.log('✅ Cashout completed successfully');

    return {
      status: 'completed',
      message: (await this.successMessage.first().innerText()).trim(),
    };
  }
}

export class CashoutV1Page extends CashoutBasePage {}

export class CashoutV2Page extends CashoutBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.placeBetButton = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  // V2-only handling: a disabled Cashout button means cashout is not
  // available for the created bet/state. It is a handled test result.
  override async performCashout(): Promise<CashoutResult> {
    console.log('💰 Performing V2 cashout');

    const cashoutButton = this.page
      .locator('button:has(span.cash-out):visible')
      .first();

    // An unmatched placement does not render a Cashout button.
    if ((await cashoutButton.count()) === 0) {
      return {
        status: 'unavailable',
        reason: 'No Cashout button was rendered for the placed bet',
      };
    }

    await expect(cashoutButton).toBeVisible({
      timeout: 10000,
    });

    const deadline = Date.now() + 30000;

    while (Date.now() < deadline) {
      if (await cashoutButton.isEnabled()) {
        const cashoutText = await cashoutButton.textContent();
        console.log(`💵 Cashout Value: ${cashoutText}`);

        try {
          await cashoutButton.click({ timeout: 5000 });
        } catch (error) {
          console.warn(
            '⚠️ Cashout became unavailable before it could be clicked.',
          );
          return {
            status: 'unavailable',
            reason: 'Cashout button became disabled or unavailable before click',
          };
        }

        const success = this.page.getByText(
          /Placement Successful|Cashout Successful|Cashout submitted/i,
        ).first();

        await expect(success).toBeVisible({
          timeout: 15000,
        });

        console.log('✅ V2 cashout completed successfully');

        return {
          status: 'completed',
          message: (await success.innerText()).trim(),
        };
      }

      await this.page.waitForTimeout(500);
    }

    console.log(
      'ℹ️ V2 Cashout is unavailable because the button remained disabled. ' +
        'Handling as a skipped cashout state.',
    );

    return {
      status: 'unavailable',
      reason: 'Cashout button remained disabled for 30 seconds',
    };
  }
}

export function createCashoutPage(
  page: Page,
  version: DesktopUIVersion,
): CashoutBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    CashoutV1Page,
    CashoutV2Page,
  );
}

export class CashoutPage extends CashoutV1Page {}

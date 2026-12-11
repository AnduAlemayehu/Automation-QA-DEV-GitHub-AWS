import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class BetslipUIBasePage {
  readonly page: Page;

  // Betslip wrapper
  betslipContainer: Locator;

  // Header
  betslipTitle: Locator;
  mainMarketButton: Locator;

  // Selection row
  selectedRunner: Locator;

  // Stake input
  stakeInput: Locator;

  // Quick stake buttons
  quickStakeButtons: Locator;

  // Action buttons
  cancelButton: Locator;
  placeBetButton: Locator;

  // Footer
  exposureLabel: Locator;

  constructor(page: Page) {
    this.page = page;

    // V1 locators remain unchanged.
    this.betslipContainer = page.locator(
      '.open-bets-wrapper',
    );

    this.betslipTitle = this.betslipContainer.locator(
      'span.header-label',
    );

    this.mainMarketButton = page
      .locator('button')
      .filter({ hasText: 'Main Market' })
      .first();

    this.selectedRunner = this.betslipContainer.locator(
      '.runner,.bet-runner',
    );

    this.stakeInput = this.betslipContainer.getByRole(
      'textbox',
      { name: /stake/i },
    );

    this.quickStakeButtons = page.locator(
      'div.stake-config',
    );

    this.cancelButton = this.betslipContainer.getByRole(
      'button',
      { name: 'Cancel' },
    ).first();

    this.placeBetButton = this.betslipContainer.getByRole(
      'button',
      { name: 'Place Bet' },
    );

    this.exposureLabel = this.betslipContainer.getByText(
      /New Exposure/i,
    );
  }

  // =============================
  // Open Betslip
  // =============================
  async openBetslip(): Promise<void> {
    console.log('🎯 Opening Betslip');

    await this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      })
      .click({ noWaitAfter: true });

    const firstEvent = this.page.locator('a.event').first();

    await expect(firstEvent).toBeVisible({
      timeout: 30000,
    });
    await firstEvent.click({ noWaitAfter: true });

    const odds = this.page
      .locator('tr.market-runner-row')
      .filter({
        hasNot: this.page.locator(
          'app-overlay[ng-reflect-text="Suspended"], ' +
            'app-overlay[ng-reflect-text="Closed"]',
        ),
      })
      .locator('a.value-cell.bg-back')
      .filter({
        has: this.page.locator(
          '.value-price:not(:has-text("-"))',
        ),
      });

    await expect(odds.first()).toBeVisible({
      timeout: 30000,
    });

    await odds.first().click();

    await expect(this.betslipContainer).toBeVisible({
      timeout: 10000,
    });

    console.log('✅ Betslip opened successfully');
  }

  // =============================
  // Validate Betslip UI
  // =============================
  async validateBetslipUI(): Promise<void> {
    console.log('🧪 Validating Betslip UI');

    await expect(this.betslipContainer).toBeVisible();
    console.log('✅ Betslip container is visible');

    await expect(this.betslipTitle).toBeVisible();
    console.log('✅ Betslip title is visible');

    await expect(this.mainMarketButton).toBeVisible();
    console.log('✅ Main Market button is visible');

    await expect(this.selectedRunner.first()).toBeVisible();
    console.log('✅ Selected runner is visible');

    // Use first() because the V1 base locator can match more than one
    // runner in a multi-selection betslip. V1 behavior is unchanged.
    await expect(this.stakeInput.first()).toBeVisible();
    console.log('✅ Stake input field is visible');

    await expect(this.quickStakeButtons.first()).toBeVisible();
    console.log('✅ Quick stake buttons section is visible');

    const quickStakeCount = await this.quickStakeButtons.count();
    expect(quickStakeCount).toBeGreaterThan(0);

    console.log(
      `✅ Quick stake buttons count validated: greater than ${quickStakeCount}`,
    );

    await expect(this.cancelButton).toBeVisible();
    console.log('✅ Cancel button is visible');

    await expect(this.placeBetButton).toBeVisible();
    console.log('✅ Place Bet button is visible');

    if (await this.exposureLabel.isVisible().catch(() => false)) {
      console.log('✅ Exposure label is visible');
    } else {
      console.log(
        'ℹ️ Exposure label is not rendered for this betslip state; ' +
        'core betslip controls were validated.',
      );
    }

    console.log('✅ Betslip UI validated successfully');
  }
}

export class BetslipUIV1Page extends BetslipUIBasePage {}

export class BetslipUIV2Page extends BetslipUIBasePage {
  constructor(page: Page) {
    super(page);

    this.betslipContainer = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.betslipTitle = this.betslipContainer.getByText(
      'Betslip',
      { exact: true },
    );

    // V2 can render several rows and hidden placement forms in the drawer.
    // Scope all controls to the visible placement form instead of a generic
    // role row, which avoids strict-mode and stale-row failures.
    this.selectedRunner = this.betslipContainer
      .locator('form#placementForm:visible .compact-runner-row')
      .first();

    this.stakeInput = this.betslipContainer
      .locator(
        'form#placementForm:visible input[formcontrolname="stake"]',
      )
      .first();

    this.quickStakeButtons = this.betslipContainer
      .locator('form#placementForm:visible')
      .getByRole('button', { name: /^\+\d+/ });

    this.cancelButton = this.betslipContainer
      .locator('form#placementForm:visible')
      .getByRole('button', { name: 'clear', exact: true })
      .first();

    this.placeBetButton = this.betslipContainer
      .locator('form#placementForm:visible')
      .getByRole('button', { name: 'Submit', exact: true });
    this.exposureLabel = this.betslipContainer
      .getByText(/New Exposure|Exposure/i)
      .first();
  }

  override async validateBetslipUI(): Promise<void> {
    console.log('🧪 Validating V2 Betslip UI');

    await expect(this.betslipContainer).toBeVisible();
    console.log('✅ Betslip container is visible');

    await expect(this.betslipTitle).toBeVisible();
    console.log('✅ Betslip title is visible');

    await expect(this.mainMarketButton).toBeVisible();
    console.log('✅ Main Market button is visible');

    await expect(this.selectedRunner).toBeVisible();
    console.log('✅ Selected runner is visible');

    // This is a UI-visibility test. Do not require the input to be enabled:
    // market minimums, insufficient balance, or read-only odds can disable
    // placement controls while the UI is still rendered correctly.
    await expect(this.stakeInput).toBeVisible();
    console.log('✅ V2 visible stake input is present');

    await expect(this.quickStakeButtons.first()).toBeVisible();
    console.log('✅ V2 quick stake buttons are visible');

    const quickStakeCount = await this.quickStakeButtons.count();
    expect(quickStakeCount).toBeGreaterThan(0);

    await expect(this.cancelButton).toBeVisible();
    console.log('✅ V2 clear button is visible');

    await expect(this.placeBetButton).toBeVisible();
    console.log('✅ V2 Submit button is visible');

    if (await this.exposureLabel.isVisible().catch(() => false)) {
      console.log('✅ V2 exposure label is visible');
    } else {
      console.log(
        'ℹ️ V2 exposure label is not rendered for this betslip state.',
      );
    }

    console.log('✅ V2 Betslip UI validated successfully');
  }
}

export function createBetslipUIPage(
  page: Page,
  version: DesktopUIVersion,
): BetslipUIBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetslipUIV1Page,
    BetslipUIV2Page,
  );
}

export class BetslipUIPage extends BetslipUIV1Page {}

import { Page, expect, Locator } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileAccountStatementCommissionBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Version-specific menu locator.
   */
  protected abstract get menuButton(): Locator;

  async openMenu() {
    await expect(this.menuButton).toBeVisible({ timeout: 15000 });
    await this.menuButton.click();
  }

  async navigateToAccountStatement() {
    await this.page
      .getByText('Account Statement', { exact: true })
      .click();
  }

  

  async verifyPageTitle() {
    await expect(this.page.locator('ion-title'))
      .toHaveText('Account Statement');
  }

  async selectLast15Days() {
    await this.page.locator('.custom-dropdown').click();

    await this.page
      .getByText('Last 15 days', { exact: true })
      .click();
  }

  async verifyCommissionDescription() {
    console.log('\n🔎 Checking for Commission transaction...');

    const commissionRow = this.page
      .locator('#account-statement-table tbody tr')
      .filter({
        has: this.page.locator('span.status-commission'),
      })
      .first();

    /*
     * Commission is not guaranteed to exist in the
     * Last 15 days report.
     *
     * If there is no commission row, this is a valid
     * business result and the test should pass.
     */
    const commissionCount = await commissionRow.count();

    if (commissionCount === 0) {
      console.log(
        'ℹ️ No commission transaction found in the Last 15 days report.'
      );
      console.log(
        '✅ This is a valid result because no commission transaction is available.'
      );

      return;
    }

    console.log('💰 Commission transaction found. Validating...');

    await expect(commissionRow).toBeVisible();

    // Verify description
    const description = (
      await commissionRow.locator('.desc-text').textContent()
    )?.trim();

    expect(description).toBeTruthy();

    expect(description).toContain('On Net Winnings');

    expect(description).toMatch(
      /\d+(\.\d+)?%\sOn\sNet\sWinnings\sof\s\d+(\.\d+)?/i
    );

    // The side badge is optional in some statement layouts.
    const sideBadge = commissionRow.locator('.side-badge');
    if (await sideBadge.count() > 0) {
      await expect(sideBadge).toHaveText('Commission');
    } else {
      console.log(
        'ℹ️ Side badge is not rendered in this statement layout.',
      );
    }

    // Verify status badge
    await expect(
      commissionRow.locator('.status-commission')
    ).toContainText('Commission');

    console.log('✅ Commission row validated successfully.');
  }
}

export class MobileAccountStatementCommissionFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileAccountStatementCommissionBasePage {

    switch (version) {
      case 'v1':
        return new MobileAccountStatementCommissionV1Page(page);

      case 'v2':
        return new MobileAccountStatementCommissionV2Page(page);

      case 'v3':
        return new MobileAccountStatementCommissionV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileAccountStatementCommissionV1Page
  extends MobileAccountStatementCommissionBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }
}

export class MobileAccountStatementCommissionV2Page
  extends MobileAccountStatementCommissionBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

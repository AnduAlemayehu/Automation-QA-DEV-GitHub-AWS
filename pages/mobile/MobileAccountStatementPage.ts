import { Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileAccountStatementBasePage {
  constructor(protected readonly page: Page) {}

  /**
   * Version-specific menu implementation.
   */
  abstract openMenu(): Promise<void>;

  async navigateToAccountStatement() {
    await this.page.getByText('Account Statement').click();
  }

  async verifyPageTitle() {
    await expect(
      this.page.locator('ion-title')
    ).toHaveText('Account Statement');
  }

  async selectLast15Days() {
    await this.page.locator('.custom-dropdown').click();

    await this.page.getByText('Last 15 days').click();

    await expect(
      this.page.getByText('Last 15 days')
    ).toBeVisible();
  }

  async verifyTableHeaders() {
    const headers = [
      'Bet ID',
      'Settled',
      'Transaction',
      'Description',
      'Odds',
      'Price',
      'Stake',
      'Status',
      'Debit',
      'Credit',
      'Balance',
    ];

    for (const header of headers) {
      await expect(
        this.page.getByRole('columnheader', {
          name: header,
        })
      ).toBeVisible();
    }
  }

  async verifyTransactionExists() {
    const rows = this.page.locator('tbody tr');

    await expect(rows.first()).toBeVisible();
  }
}

export function createMobileAccountStatementPage(
  page: Page,
  version: MobileUIVersion,
): MobileAccountStatementBasePage {
  switch (version) {
    case "v1":
      return new MobileAccountStatementV1Page(page);

    case "v2":
      return new MobileAccountStatementV2Page(page);
    
    case "v3":
      return new MobileAccountStatementV3Page(page);

    default:
      throw new Error(
        `Unsupported Mobile Account Statement UI version: ${version}`,
      );
  }
}

export class MobileAccountStatementV1Page
  extends MobileAccountStatementBasePage {

  async openMenu() {
    await this.page.getByRole('button', {
      name: 'menu',
    }).click();
  }
}

export class MobileAccountStatementV2Page
  extends MobileAccountStatementBasePage {

  async openMenu() {
    await this.page.locator('ion-menu-button')
      .click();
  }
}

export class MobileAccountStatementV3Page extends MobileAccountStatementBasePage {
  async openMenu() {
    await this.page
      .locator('ion-menu-button')
      .locator('ion-icon')
      .click();
  }
}

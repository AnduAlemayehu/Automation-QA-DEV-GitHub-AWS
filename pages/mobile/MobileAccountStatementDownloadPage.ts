import { Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileAccountStatementDownloadBasePage {
  constructor(protected readonly page: Page) {}

  // Version-specific because the menu locator differs
  abstract openMenu(): Promise<void>;

  async navigateToAccountStatement(): Promise<void> {
    await this.page.getByText('Account Statement').click();
  }

  async verifyPageTitle(): Promise<void> {
    await expect(
      this.page.locator('ion-title')
    ).toHaveText('Account Statement');
  }

  async selectLast15Days(): Promise<void> {
    await this.page
      .locator('.custom-dropdown')
      .click();

    await this.page
      .getByText('Last 15 days', { exact: true })
      .last()
      .click();
  }

  async getTransactionRows() {
    return this.page.locator('tbody tr');
  }

  async verifyTransactionsExist(): Promise<void> {
    const rows = await this.getTransactionRows();

    await expect(rows.first()).toBeVisible();

    const count = await rows.count();

    expect(count).toBeGreaterThan(0);
  }

  async exportFile(): Promise<void> {
    const downloadPromise =
      this.page.waitForEvent('download');

    await this.page
      .getByText('Export')
      .click();

    const download =
      await downloadPromise;

    const fileName =
      download.suggestedFilename();

    expect(fileName).toBeTruthy();

    console.log(
      `📥 Export downloaded: ${fileName}`
    );
  }
}

export function createMobileAccountStatementDownloadPage(
  page: Page,
  version: MobileUIVersion,
): MobileAccountStatementDownloadBasePage {

  switch (version) {

    case 'v1':
      return new MobileAccountStatementDownloadV1Page(page);

    case 'v2':
      return new MobileAccountStatementDownloadV2Page(page);

    case 'v3':
      return new MobileAccountStatementDownloadV2Page(page);

    default:
      throw new Error(
        `❌ Unsupported Mobile UI version: ${version}`
      );
  }
}

export class MobileAccountStatementDownloadV1Page
  extends MobileAccountStatementDownloadBasePage {

  async openMenu(): Promise<void> {
    console.log(
      '📱 Account Statement Download: V1 menu'
    );

    await this.page
      .getByRole('button', {
        name: 'menu',
      })
      .click();
  }
}

export class MobileAccountStatementDownloadV2Page
  extends MobileAccountStatementDownloadBasePage {

  async openMenu(): Promise<void> {
    console.log(
      '📱 Account Statement Download: V2 menu'
    );

    await this.page.locator('ion-menu-button')
      .click();
  }
}

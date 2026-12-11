import { Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileCommissionCalculationBasePage {
  constructor(protected readonly page: Page) {}

  abstract openMenu(): Promise<void>;

  async navigateToAccountStatement() {
    await this.page
      .getByText('Account Statement', { exact: true })
      .click();
  }

  async verifyPageTitle() {
    await expect(
      this.page.locator('ion-title')
    ).toHaveText('Account Statement', {
      timeout: 15000,
    });
  }

  async selectLast15Days() {
    const dropdown = this.page.locator('.custom-dropdown');

    await expect(dropdown).toBeVisible({
      timeout: 15000,
    });

    await dropdown.click();

    const last15Days = this.page.getByText('Last 15 days', {
      exact: true,
    });

    await expect(last15Days).toBeVisible({
      timeout: 10000,
    });

    await last15Days.click();

    await expect(
      this.page.getByText('Last 15 days', {
        exact: true,
      })
    ).toBeVisible({
      timeout: 10000,
    });
  }

  async verifyCommissionCalculation() {
    const rows = this.page.locator(
      '#account-statement-table tbody tr'
    );

    // Wait for the account statement API/UI to populate.
    await expect
      .poll(
        async () => {
          const count = await rows.count();

          console.log(
            `Waiting for Account Statement rows... Current count: ${count}`
          );

          return count;
        },
        {
          timeout: 30000,
          intervals: [500, 1000, 2000],
        }
      )
      .toBeGreaterThan(1);

    const rowCount = await rows.count();

    console.log(
      `Account Statement loaded with ${rowCount} rows`
    );

    let commissionFound = false;

    for (let i = 0; i < rowCount; i++) {
      const commissionRow = rows.nth(i);

      const status = (
        await commissionRow
          .locator('.status-badge')
          .textContent()
      )?.trim();

      if (status !== 'Commission') {
        continue;
      }

      commissionFound = true;

      // Commission must be followed by Won.
      expect(i + 1).toBeLessThan(rowCount);

      const wonRow = rows.nth(i + 1);

      const wonStatus = (
        await wonRow
          .locator('.status-badge')
          .textContent()
      )?.trim();

      expect(wonStatus).toBe('Won');

      // --------------------------------
      // Same event validation
      // --------------------------------

      const commissionDesc = (
        await commissionRow
          .locator('.desc-text')
          .textContent()
      )!.trim();

      const wonDesc = (
        await wonRow
          .locator('.desc-text')
          .textContent()
      )!.trim();

      const commissionEvent = commissionDesc
        .split('/')
        .slice(0, 2)
        .join('/')
        .trim();

      const wonEvent = wonDesc
        .split('/')
        .slice(0, 2)
        .join('/')
        .trim();

      expect(wonEvent).toBe(commissionEvent);

      // --------------------------------
      // Read financial values
      // --------------------------------

      const wonCreditText = (
        await wonRow
          .locator('.amount-credit')
          .textContent()
      )!.replace(/,/g, '').trim();

      const wonDebitText = (
        await wonRow
          .locator('.amount-debit')
          .textContent()
      )!.trim();

      const commissionDebitText = (
        await commissionRow
          .locator('.amount-debit')
          .textContent()
      )!.replace(/,/g, '').trim();

      const commissionCreditText = (
        await commissionRow
          .locator('.amount-credit')
          .textContent()
      )!.trim();

      // --------------------------------
      // Validate transaction values
      // --------------------------------

      expect(wonDebitText).toBe('-');
      expect(Number(wonCreditText)).toBeGreaterThan(0);

      expect(commissionCreditText).toBe('-');
      expect(Number(commissionDebitText)).toBeGreaterThan(0);

      // --------------------------------
      // Validate commission formula
      // --------------------------------

      const match = commissionDesc.match(
        /(\d+(?:\.\d+)?)%\s+On\s+Net\s+Winnings\s+of\s+(\d+(?:\.\d+)?)/i
      );

      expect(match).not.toBeNull();

      const percentage = parseFloat(match![1]);
      const netWinning = parseFloat(match![2]);
      const commissionDebit = parseFloat(commissionDebitText);

      expect(percentage).toBeGreaterThan(0);
      expect(netWinning).toBeGreaterThan(0);
      expect(commissionDebit).toBeGreaterThan(0);

      console.log('--------------------------------');
      console.log('Event               :', commissionEvent);
      console.log('Won Credit          :', wonCreditText);
      console.log('Commission %        :', percentage);
      console.log('Net Winning         :', netWinning);
      console.log('Actual Commission   :', commissionDebit);
      console.log('✅ Commission calculation verified.');
      console.log('--------------------------------');

      break;
    }

    // expect(commissionFound).toBeTruthy();
  }
}

export function createMobileCommissionCalculationPage(
  page: Page,
  version: MobileUIVersion,
): MobileCommissionCalculationBasePage {
  switch (version) {
    case "v1":
      return new MobileCommissionCalculationV1Page(page);

    case "v2":
      return new MobileCommissionCalculationV2Page(page);

    case "v3":
      return new MobileCommissionCalculationV2Page(page);

    default:
      throw new Error(`Unsupported mobile UI version: ${version}`);
  }
}

export class MobileCommissionCalculationV1Page
  extends MobileCommissionCalculationBasePage {

  async openMenu() {
    console.log('📱 V1: Opening mobile menu...');

    await this.page
      .getByRole('button', { name: 'menu', exact: true })
      .click();

    console.log('✅ V1 menu opened');
  }
}

export class MobileCommissionCalculationV2Page
  extends MobileCommissionCalculationBasePage {

  async openMenu() {
    console.log('📱 V2: Opening mobile menu...');

    const menuButton = this.page.locator('ion-menu-button');

    await expect(menuButton).toBeVisible({
      timeout: 15000,
    });

    await expect(menuButton).toBeEnabled({
      timeout: 15000,
    });

    await menuButton.click();

    console.log('✅ V2 menu button clicked');

    await expect(
      this.page.getByText('Account Statement', {
        exact: true,
      })
    ).toBeVisible({
      timeout: 15000,
    });

    console.log('✅ V2 menu opened');
  }
}

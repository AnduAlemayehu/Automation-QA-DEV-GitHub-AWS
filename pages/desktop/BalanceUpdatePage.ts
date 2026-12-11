import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type WalletValues = {
  balance: number;
  exposure: number;
  available: number;
};

export abstract class BalanceUpdateBasePage {
  readonly page: Page;

  // Header balances
  protected readonly balanceContainer: Locator;
  protected readonly exposureContainer: Locator;
  protected readonly availableContainer: Locator;

  // Actions
  protected readonly refreshButton: Locator;
  protected readonly profileMenu: Locator;
  protected readonly accountStatementMenu: Locator;

  // Filters and table
  protected readonly dateDropdown: Locator;
  protected readonly firstRowBalanceCell: Locator;

  constructor(page: Page) {
    this.page = page;

    this.balanceContainer = page.locator(
      'text=BALANCE:',
    );
    this.exposureContainer = page.locator(
      'text=EXPOSURE:',
    );
    this.availableContainer = page.locator(
      'text=AVL. TO BET:',
    );

    this.refreshButton = page.getByText('refresh', {
      exact: true,
    });

    this.profileMenu = page
      .locator('button')
      .filter({ hasText: /^$/ })
      .first();

    this.accountStatementMenu = page.getByRole('menuitem', {
      name: 'Account Statement',
      exact: true,
    });

    this.dateDropdown = page.getByRole('combobox');

    this.firstRowBalanceCell = page
      .locator('table tbody tr')
      .first()
      .locator('td')
      .last();
  }

  // =============================
  // Verify home page
  // =============================
  async verifyHomePage(): Promise<void> {
    await expect(
      this.page.getByRole('link', {
        name: 'In-Play',
        exact: true,
      }),
    ).toBeVisible({ timeout: 15000 });
  }

  // =============================
  // Refresh balances
  // =============================
  async refreshBalance(): Promise<void> {
    await expect(this.refreshButton).toBeVisible({
      timeout: 10000,
    });

    await this.refreshButton.click();
    await this.page.waitForTimeout(2000);
  }

  // =============================
  // Parse money values
  // =============================
  parseAmount(text: string): number {
    const normalized = text
      .replace(/,/g, '')
      .replace(/[^0-9.-]/g, '')
      .trim();

    const amount = Number(normalized);

    if (!normalized || !Number.isFinite(amount)) {
      throw new Error(`Could not parse money value from: "${text}"`);
    }

    return amount;
  }

  // =============================
  // Capture legacy/V1 header balances
  // =============================
  async captureHeaderBalances(): Promise<WalletValues> {
    const balanceText = await this.balanceContainer.textContent();
    const exposureText = await this.exposureContainer.textContent();
    const availableText = await this.availableContainer.textContent();

    return {
      balance: this.parseAmount(balanceText ?? ''),
      exposure: this.parseAmount(exposureText ?? ''),
      available: this.parseAmount(availableText ?? ''),
    };
  }

  // =============================
  // Navigate to Account Statement
  // =============================
  async gotoAccountStatement(): Promise<void> {
    await expect(this.profileMenu).toBeVisible({
      timeout: 10000,
    });

    await this.profileMenu.click();

    await expect(this.accountStatementMenu).toBeVisible({
      timeout: 10000,
    });

    await this.accountStatementMenu.click();
  }

  // =============================
  // Select last 15 days
  // =============================
  async selectLast15Days(): Promise<void> {
    const todayDropdown = this.page.getByRole('combobox', {
      name: 'Just for Today',
    });

    await expect(todayDropdown).toBeVisible({
      timeout: 10000,
    });

    await todayDropdown.click();

    const last15Option = this.page.getByText(
      'Last 15 days',
      { exact: true },
    );

    await expect(last15Option).toBeVisible({
      timeout: 5000,
    });

    await last15Option.click();
    await this.page.waitForTimeout(3000);

    await expect(
      this.page.getByRole('columnheader', {
        name: 'Settled',
        exact: true,
      }),
    ).toBeVisible({ timeout: 10000 });
  }

  // =============================
  // Read latest statement balance
  // =============================
  async getLatestStatementBalance(): Promise<number> {
    const text = await this.firstRowBalanceCell.textContent();
    console.log('📄 First Row Balance:', text);

    return this.parseAmount(text ?? '');
  }

  // =============================
  // Read wallet values
  // =============================
  async getWalletValues(): Promise<WalletValues> {
    return {
      balance: this.parseAmount(
        await this.page.locator('.balance-val').innerText(),
      ),
      exposure: this.parseAmount(
        await this.page.locator('.exposure-val').first().innerText(),
      ),
      available: this.parseAmount(
        await this.page.locator('.exposure-val').nth(1).innerText(),
      ),
    };
  }

  // =============================
  // Screenshot
  // =============================
  async captureScreenshot(name: string): Promise<void> {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}.png`,
      fullPage: true,
    });

    console.log(`📸 Screenshot captured: ${name}`);
  }
}

export class BalanceUpdateV1Page extends BalanceUpdateBasePage {}

export class BalanceUpdateV2Page extends BalanceUpdateBasePage {
  override async gotoAccountStatement(): Promise<void> {
    const userButton = this.page.locator(
      '.v2-user-dropdown-wrapper button.user-text-dropdown-btn',
    );

    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const accountStatement = this.page.getByRole('menuitem', {
      name: 'Account Statement',
      exact: true,
    });

    await expect(accountStatement).toBeVisible({ timeout: 10000 });
    await accountStatement.click();
  }

  private async readHeaderAmount(label: string): Promise<number> {
    const valueContainer = this.page
      .getByText(label, { exact: true })
      .first()
      .locator('..');

    await expect(valueContainer).toBeVisible({
      timeout: 15000,
    });

    const rawValue = await valueContainer.innerText();
    const withoutLabel = rawValue.replace(label, '').trim();
    const amount = this.parseAmount(withoutLabel);

    if (!Number.isFinite(amount)) {
      throw new Error(
        `Could not read V2 ${label} amount from "${rawValue}"`,
      );
    }

    return amount;
  }

  override async getWalletValues(): Promise<WalletValues> {
    return {
      balance: await this.readHeaderAmount('Balance:'),
      exposure: await this.readHeaderAmount('Exposure:'),
      available: await this.readHeaderAmount('Avl. to bet:'),
    };
  }
}

export function createBalanceUpdatePage(
  page: Page,
  version: DesktopUIVersion,
): BalanceUpdateBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BalanceUpdateV1Page,
    BalanceUpdateV2Page,
  );
}

export class BalanceUpdatePage extends BalanceUpdateV1Page {}

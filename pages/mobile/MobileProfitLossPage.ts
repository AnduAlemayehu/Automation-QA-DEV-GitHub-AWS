import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileProfitLossBasePage {
  protected readonly page: Page;

  protected abstract get menuButton(): Locator;
  protected abstract get pageTitle(): Locator;

  constructor(page: Page) {
    this.page = page;
  }

  // ============================================
  // 🔹 Menu Navigation
  // ============================================

  async openMenu(): Promise<void> {
    await this.menuButton.click();
  }

  async navigateToProfitLoss(): Promise<void> {
    await this.page
      .getByText('Profit & Loss', { exact: true })
      .click();
  }

  // ============================================
  // 🔹 Verify Page
  // ============================================

  async verifyPageTitle(): Promise<void> {
    await expect(this.pageTitle).toBeVisible({
      timeout: 60000,
    });

    console.log('✔ Profit & Loss page loaded');
  }

  // ============================================
  // 🔹 Date Filter
  // ============================================

  async selectLast15Days(): Promise<void> {
    console.log('\n📅 Selecting date filter...');

    const dateDropdown = this.page
      .locator('div')
      .filter({ hasText: 'Today' })
      .nth(1);

    await dateDropdown.click();

    await this.page
      .getByText('Last 15 Days', { exact: true })
      .click();

    console.log('✔ Last 15 Days filter selected');
  }

  // ============================================
  // 🔹 Validate PnL Components
  // ============================================

  async verifyPnLHeaders(): Promise<void> {
    console.log('\n🧾 Validating PnL page elements');

    const elements = [
      {
        name: 'Total Profit/Loss',
        locator: this.page.getByText('Total Profit/Loss', {
          exact: true,
        }),
      },
      {
        name: 'Sport Name',
        locator: this.page
          .locator('.sport-card__name')
          .first(),
      },
      {
        name: 'Market Count',
        locator: this.page
          .locator('.sport-card__sub')
          .first(),
      },
      {
        name: 'Market Name',
        locator: this.page
          .locator('.market-row__name')
          .first(),
      },
      {
        name: 'Market Type',
        locator: this.page
          .locator('.market-row__type')
          .first(),
      },
      {
        name: 'PnL Amount',
        locator: this.page
          .locator('.sport-card__amount')
          .first(),
      },
    ];

    for (const item of elements) {
      await expect(item.locator).toBeVisible({
        timeout: 10000,
      });

      console.log(`✔ Verified: ${item.name}`);
    }

    console.log('✅ PnL structure validated');
  }

  // ============================================
  // 🔹 Validate Markets
  // ============================================

  async verifyMarketsExist(): Promise<void> {
    const markets = this.page.locator('.market-row__name');

    const count = await markets.count();

    console.log(`📊 Markets found: ${count}`);

    expect(count).toBeGreaterThan(0);
  }

  // ============================================
  // 🔹 Validate PnL Values
  // ============================================

  async verifyPnLValues(): Promise<void> {
    console.log('\n💰 Checking PnL values');

    const pnlValues = this.page.locator('.profit, .loss');

    const count = await pnlValues.count();

    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < Math.min(count, 5); i++) {
      const value = await pnlValues
        .nth(i)
        .innerText();

      expect(value.trim()).not.toBe('');

      console.log(`✔ PnL value: ${value}`);
    }
  }

  // ============================================
  // 🔹 Open First Market
  // ============================================

  async openFirstMarket(): Promise<void> {
    console.log('\n🔎 Opening first available market...');

    const sportCards = this.page.locator(
      'app-profit-and-loss-collapsible'
    );

    const sportCount = await sportCards.count();

    expect(sportCount).toBeGreaterThan(0);

    console.log(`🏆 Sports found: ${sportCount}`);

    for (let i = 0; i < sportCount; i++) {
      const sportCard = sportCards.nth(i);

      const sportName = (
        await sportCard
          .locator('.sport-card__name')
          .innerText()
      ).trim();

      console.log(`🏆 Checking sport: ${sportName}`);

      const marketRows = sportCard.locator('.market-row');

      const marketCount = await marketRows.count();

      console.log(
        `📊 ${sportName}: ${marketCount} market(s)`
      );

      if (marketCount === 0) {
        continue;
      }

      const firstMarket = marketRows.first();

      const marketName = (
        await firstMarket
          .locator('.market-row__name')
          .innerText()
      ).trim();

      console.log(
        `🎯 Opening market: ${marketName}`
      );

      // Sport may be collapsed.
      const marketsContainer = sportCard.locator(
        '.sport-card__markets'
      );

      const style = await marketsContainer.getAttribute(
        'style'
      );

      if (style?.includes('height: 0px')) {
        await sportCard
          .locator('.sport-card__header')
          .click();
      }

      await expect(firstMarket).toBeVisible({
        timeout: 10000,
      });

      await firstMarket.click();

      console.log(
        `✔ Market details opened: ${marketName}`
      );

      return;
    }

    throw new Error(
      '❌ No market was available to open'
    );
  }

  // ============================================
  // 🔹 Detailed PnL Breakdown
  // ============================================

  async verifyDetailedPnLBreakdown(): Promise<void> {
    console.log('\n🔎 Validating bet breakdown');

    const details = [
      '.bet-card__id',
      '.bet-card__date',
      '.bet-card__runner',
      '.bet-card__side-badge',
      '.bet-card__detail',
      '.bet-card__pnl',
    ];

    for (const selector of details) {
      await expect(
        this.page.locator(selector).first()
      ).toBeVisible({
        timeout: 10000,
      });

      console.log(
        `✔ Breakdown field: ${selector}`
      );
    }

    console.log(
      '✅ Detailed PnL breakdown available'
    );
  }

  // ============================================
  // 🔹 Complete Test Flow
  // ============================================

  async validateProfitLossPage(): Promise<void> {
    await this.openMenu();

    await this.navigateToProfitLoss();

    await this.verifyPageTitle();

    await this.selectLast15Days();

    await this.verifyPnLHeaders();

    await this.verifyMarketsExist();

    await this.verifyPnLValues();

    await this.openFirstMarket();

    await this.verifyDetailedPnLBreakdown();
  }
}

export class MobileProfitLossFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileProfitLossBasePage {
    switch (version) {
      case 'v1':
        console.log('🔧 Using Mobile Profit & Loss V1 POM');
        return new MobileProfitLossV1Page(page);

      case 'v2':
        console.log('🔧 Using Mobile Profit & Loss V2 POM');
        return new MobileProfitLossV2Page(page);

      case 'v3':
        return new MobileProfitLossV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`
        );
    }
  }
}

export class MobileProfitLossV1Page extends MobileProfitLossBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }

  protected get pageTitle(): Locator {
    return this.page.getByText('Profit & Loss', {
      exact: true,
    });
  }
}

export class MobileProfitLossV2Page extends MobileProfitLossBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }

  protected get pageTitle(): Locator {
    return this.page.locator('ion-title');
  }
}

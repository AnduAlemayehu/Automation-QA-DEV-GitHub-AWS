import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileTabSwitchBasePage {
  constructor(protected readonly page: Page) {}

  // ============================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================

  protected abstract getTab(tabName: string): Locator;

  protected abstract get gameRow(): Locator;

  protected abstract get noEventsText(): Locator;

  protected abstract get closedText(): Locator;

  protected abstract get suspendedText(): Locator;

  // ============================================
  // CLICK TAB
  // ============================================

  async clickTab(tabName: string): Promise<void> {
    const tab = this.getTab(tabName);

    await expect(tab).toBeVisible({
      timeout: 15000,
    });

    await tab.click();
  }

  // ============================================
  // WAIT FOR TAB CONTENT
  // ============================================

  async waitForTabContent(): Promise<void> {
    const row = this.gameRow.first();

    const emptyState = this.noEventsText
      .or(this.closedText)
      .or(this.suspendedText);

    await expect(
      row.or(emptyState).first()
    ).toBeVisible({
      timeout: 15000,
    });
  }

  // ============================================
  // MEASURE TAB SWITCH
  // ============================================

  async measureTabSwitch(tabName: string): Promise<number> {
    const start = Date.now();

    await this.clickTab(tabName);

    await this.waitForTabContent();

    const duration = Date.now() - start;

    console.log(
      `⏱ ${tabName} Load Time: ${(duration / 1000).toFixed(2)} s`
    );

    return duration;
  }
}

export class MobileTabSwitchPageFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileTabSwitchBasePage {
    switch (version) {
      case "v1":
        return new MobileTabSwitchV1Page(page);

      case "v2":
        return new MobileTabSwitchV2Page(page);

      case "v3":
        return new MobileTabSwitchV2Page(page);

      default:
        throw new Error(
          `❌ Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileTabSwitchV1Page
  extends MobileTabSwitchBasePage
{
  // ============================================
  // TABS
  // ============================================

  protected getTab(tabName: string): Locator {
    return this.page.getByLabel(
      new RegExp(`^${tabName}\\s+tab$`, "i"),
    );
  }

  // ============================================
  // GAME ROW
  // ============================================

  protected get gameRow(): Locator {
    return this.page.locator("app-game-row");
  }

  // ============================================
  // EMPTY STATE
  // ============================================

  protected get noEventsText(): Locator {
    return this.page.getByText("No events Found");
  }

  protected get closedText(): Locator {
    return this.page.getByText("Closed");
  }

  protected get suspendedText(): Locator {
    return this.page.getByText("Suspended");
  }
}

export class MobileTabSwitchV2Page
  extends MobileTabSwitchBasePage
{
  // ============================================
  // TABS
  // ============================================

  protected getTab(tabName: string): Locator {
    return this.page.getByRole("tab", {
      name: tabName,
    });
  }

  // ============================================
  // GAME ROW
  // ============================================

  protected get gameRow(): Locator {
    return this.page.locator("app-v2-game-row");
  }

  // ============================================
  // EMPTY STATE
  // ============================================

  protected get noEventsText(): Locator {
    return this.page.getByText("No events Found");
  }

  protected get closedText(): Locator {
    return this.page.getByText("Closed");
  }

  protected get suspendedText(): Locator {
    return this.page.getByText("Suspended");
  }
}

import { Page, Locator } from "@playwright/test";

import { DesktopLoginBasePage } from "./DesktopLoginBasePage";

export class DesktopLoginV1Page
  extends DesktopLoginBasePage
{
  protected readonly accountHeader: Locator;
  protected readonly balanceDisplay: Locator;
  protected readonly balanceText: Locator;
  protected readonly usernameLabel: Locator;

  constructor(page: Page) {
    super(page);

    // ----------------------------------------
    // V1 Logged-in Header
    // ----------------------------------------

    this.accountHeader = page.locator(
      ".header-wrapper",
    );

    this.balanceDisplay = page.locator(
      "app-balance-display",
    );

    this.balanceText = page.locator(
      "app-balance-display .balance-val",
    );

    this.usernameLabel = page.locator(
      ".welcome-text",
    );
  }

  protected async handleBeforeLogin(): Promise<void> {
    console.log("🔐 Desktop V1 login flow");
    await super.handleBeforeLogin();
  }
}
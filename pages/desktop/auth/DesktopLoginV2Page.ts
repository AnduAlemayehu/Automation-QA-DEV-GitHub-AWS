import { expect } from "@playwright/test";

import { DesktopLoginBasePage } from "./DesktopLoginBasePage";

export class DesktopLoginV2Page
  extends DesktopLoginBasePage
{
  // ----------------------------------------
  // V2 Logged-in UI
  // ----------------------------------------

  protected readonly accountHeader =
    this.page.locator(".v2-top-tier");

  protected readonly balanceDisplay =
    this.page.locator("app-balance-display");

  protected readonly balanceText =
    this.page.locator(".v2-balance-exp-stack");

  protected readonly usernameLabel =
    this.page.locator(".username-text");

  // ----------------------------------------
  // V2 Age Verification
  // ----------------------------------------

  private readonly ageVerification =
    this.page.locator(
      ".age-verification-card",
    );

  private readonly ageYesButton =
    this.page.locator(
      "button.btn-verify.btn-yes",
    );

  protected async handleBeforeLogin(): Promise<void> {
    console.log("🔐 Desktop V2 login flow");

    const visible =
      await this.ageVerification
        .isVisible()
        .catch(() => false);

    if (!visible) {
      return;
    }

    console.log(
      "✅ Desktop V2 Age Verification displayed",
    );

    await expect(
      this.ageYesButton,
    ).toBeVisible({
      timeout: 10000,
    });

    await this.ageYesButton.click();

    await expect(
      this.ageVerification,
    ).toBeHidden({
      timeout: 10000,
    });

    console.log(
      "✅ Desktop V2 Age Verification completed",
    );
  }
}
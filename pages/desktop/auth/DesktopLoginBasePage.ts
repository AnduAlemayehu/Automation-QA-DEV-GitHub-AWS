
import { Page, Locator, expect } from "@playwright/test";

export abstract class DesktopLoginBasePage {
  protected readonly page: Page;

  // ----------------------------------------
  // Login
  // ----------------------------------------

  protected readonly usernameInput: Locator;
  protected readonly passwordInput: Locator;
  protected readonly loginButton: Locator;

  private readonly ageVerificationOverlay: Locator;
  private readonly ageVerificationYesButton: Locator;

  // ----------------------------------------
  // Logged-in UI
  // ----------------------------------------

  protected abstract readonly accountHeader: Locator;
  protected abstract readonly balanceDisplay: Locator;
  protected abstract readonly balanceText: Locator;
  protected abstract readonly usernameLabel: Locator;

  // ----------------------------------------
  // Navigation
  // ----------------------------------------

  protected readonly inPlayLink: Locator;
  protected readonly myMarketsLink: Locator;

  constructor(page: Page) {
    this.page = page;

    // ----------------------------------------
    // Login
    // ----------------------------------------

    this.usernameInput = page.getByRole("textbox", {
      name: "Username",
    });

    this.passwordInput = page.getByRole("textbox", {
      name: "Password",
    });

    this.loginButton = page.getByRole("button", {
      name: "Log In",
      exact: true,
    });

    this.ageVerificationOverlay = page.locator(
      ".age-verification-overlay",
    );

    this.ageVerificationYesButton =
      this.ageVerificationOverlay.getByRole("button", {
        name: "YES",
        exact: true,
      });

    // ----------------------------------------
    // Navigation
    // ----------------------------------------

    this.inPlayLink = page.getByRole("link", {
      name: "In-Play",
      exact: true,
    });

    this.myMarketsLink = page.getByRole("link", {
      name: "My Markets",
      exact: true,
    });
  }

  // ----------------------------------------
  // Age verification
  // ----------------------------------------

  private async dismissAgeVerification(): Promise<void> {
    const ageVisible =
      await this.ageVerificationOverlay
        .isVisible()
        .catch(() => false);

    if (!ageVisible) {
      return;
    }

    console.log(
      "🔞 Age verification detected",
    );

    await expect(
      this.ageVerificationYesButton,
    ).toBeVisible({
      timeout: 15000,
    });

    await this.ageVerificationYesButton.click();

    console.log(
      "🖱️ Clicked age verification YES",
    );

    await expect(
      this.ageVerificationOverlay,
    ).toBeHidden({
      timeout: 15000,
    });

    console.log(
      "✅ Age verification completed",
    );
  }

  // ----------------------------------------
  // Version-specific pre-login flow
  // ----------------------------------------

  protected async handleBeforeLogin(): Promise<void> {
    console.log(
      "⏳ Waiting for age verification / login screen...",
    );

    await expect.poll(
      async () => {
        const ageVisible =
          await this.ageVerificationOverlay
            .isVisible()
            .catch(() => false);

        const loginVisible =
          await this.usernameInput
            .isVisible()
            .catch(() => false);

        return ageVisible || loginVisible;
      },
      {
        timeout: 30000,
        intervals: [250, 500, 1000],
        message: "Waiting for age verification or login form",
      },
    ).toBe(true);

    await this.dismissAgeVerification();

    await expect(
      this.usernameInput,
    ).toBeVisible({
      timeout: 30000,
    });

    console.log(
      "✅ Username field is visible",
    );
  }

  // ----------------------------------------
  // Login
  // ----------------------------------------

  async login(
    username: string,
    password: string,
  ): Promise<void> {
    console.log(
      "🔐 Desktop login flow started",
    );

    await this.handleBeforeLogin();

    await expect(
      this.usernameInput,
    ).toBeVisible({
      timeout: 30000,
    });

    await expect(
      this.passwordInput,
    ).toBeVisible({
      timeout: 15000,
    });

    await this.usernameInput.fill(username);

    await this.passwordInput.fill(password);

    await expect(
      this.loginButton,
    ).toBeEnabled({
      timeout: 15000,
    });

    await this.loginButton.click();

    console.log(
      "✅ Login form submitted",
    );
  }

  // ----------------------------------------
  // Login success
  // ----------------------------------------

  async verifyLoginSuccess(): Promise<void> {
    console.log(
      "⏳ Verifying desktop login success...",
    );

    await expect(
      this.usernameLabel,
    ).toBeVisible({
      timeout: 15000,
    });

    console.log(
      "✅ Desktop login successful!",
    );
  }

  // ----------------------------------------
  // Authentication state
  // ----------------------------------------

  async isLoggedIn(): Promise<boolean> {
    const timeoutMs = 30000;
    const deadline = Date.now() + timeoutMs;

    console.log(
      "🔐 Waiting for desktop authentication state...",
    );

    while (Date.now() < deadline) {

      // 1. Handle age verification first.
      await this.dismissAgeVerification();

      // 2. Check authenticated account marker.
      const accountVisible =
        await this.usernameLabel
          .isVisible()
          .catch(() => false);

      if (accountVisible) {
        console.log(
          "🔐 Existing desktop authenticated session detected",
        );

        return true;
      }

      // 3. Check login form.
      const loginVisible =
        await this.usernameInput
          .isVisible()
          .catch(() => false);

      if (loginVisible) {
        console.log(
          "🔐 Desktop login form is available",
        );

        return false;
      }

      // 4. Neither state is available yet.
      await this.page.waitForTimeout(250);
    }

    // ----------------------------------------
    // Authentication state timeout diagnostics
    // ----------------------------------------

    const ageVisible =
      await this.ageVerificationOverlay
        .isVisible()
        .catch(() => false);

    const loginVisible =
      await this.usernameInput
        .isVisible()
        .catch(() => false);

    const accountVisible =
      await this.usernameLabel
        .isVisible()
        .catch(() => false);

    throw new Error(
      [
        "Unable to determine desktop authentication state",
        `after ${timeoutMs}ms.`,
        `URL: ${this.page.url()}`,
        `Age verification visible: ${ageVisible}`,
        `Login form visible: ${loginVisible}`,
        `Account marker visible: ${accountVisible}`,
      ].join(" "),
    );
  }

  // ----------------------------------------
  // Page ready
  // ----------------------------------------

  async verifyPageLoad(): Promise<void> {
    await expect(
      this.inPlayLink,
    ).toBeVisible({
      timeout: 15000,
    });
  }

  // ----------------------------------------
  // Complete login flow
  // ----------------------------------------

  async loginAndWait(
    username: string,
    password: string,
  ): Promise<void> {
    await this.login(
      username,
      password,
    );

    await this.verifyLoginSuccess();

    await this.verifyPageLoad();
  }
}

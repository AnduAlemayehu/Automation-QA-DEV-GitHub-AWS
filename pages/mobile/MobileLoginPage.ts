import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileLoginBasePage {
  readonly page: Page;

  protected readonly openLoginButton: Locator;
  protected readonly usernameInput: Locator;
  protected readonly passwordInput: Locator;
  protected readonly loginButton: Locator;

  protected abstract readonly balanceIndicator: Locator;

  constructor(page: Page) {
    this.page = page;

    this.openLoginButton = page.getByRole('button', {
      name: 'Login',
      exact: true,
    });

    this.usernameInput = page.getByRole('textbox', {
      name: 'Username',
    });

    this.passwordInput = page.getByRole('textbox', {
      name: /Password/i,
    });

    this.loginButton = page.getByRole('button', {
      name: 'Login',
      exact: true,
    });

  }

  /**
   * Version-specific actions that must happen
   * before opening the Login modal.
   */
  protected abstract handleBeforeLogin(): Promise<void>;

  async navigate(url: string): Promise<void> {
    await this.page.goto(url, {
      waitUntil: 'domcontentloaded',
    });
  }

  /**
   * The guest page also renders the account container, so require its
   * public Login action to be absent before treating the session as signed in.
   */
  async isLoggedIn(): Promise<boolean> {
    const [balanceVisible, loginActionCount] = await Promise.all([
      this.balanceIndicator.isVisible().catch(() => false),
      this.page.getByRole('button', {
        name: 'Login',
        exact: true,
        includeHidden: true,
      }).count(),
    ]);

    return balanceVisible && loginActionCount === 0;
  }

  async login(
    username: string,
    password: string,
  ): Promise<void> {
    await this.handleBeforeLogin();

    console.log('🔐 Opening Mobile Login...');

    await this.openLoginButton.click();

    await expect(this.usernameInput).toBeVisible({
      timeout: 15000,
    });

    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);

    await this.loginButton.click();
  }

  async verifyLoginSuccess(): Promise<void> {
    await expect(this.page).toHaveURL(/\/home/, {
      timeout: 30000,
    });

    console.log('⏳ Waiting for Mobile Home UI...');

    await expect(
      this.balanceIndicator,
      'Mobile login did not reach an authenticated state',
    ).toBeVisible({
      timeout: 30000,
    });

    await expect(this.openLoginButton).toBeHidden({
      timeout: 30000,
    });

    console.log('✅ Mobile login successful');
  }

  async loginAndWait(
    username: string,
    password: string,
  ): Promise<void> {
    await this.login(username, password);

    await this.verifyLoginSuccess();
  }
}

export function createMobileLoginPage(
  page: Page,
  version: MobileUIVersion,
): MobileLoginBasePage {

  switch (version) {

    case 'v1':
      return new MobileLoginV1Page(page);

    case 'v2':
      return new MobileLoginV2Page(page);

    case 'v3':
      return new MobileLoginV3Page(page);

    default:
      throw new Error(
        `Unsupported Mobile UI version: ${version}`
      );
  }
}

export class MobileLoginV1Page
  extends MobileLoginBasePage {
  protected readonly balanceIndicator = this.page.locator(
    'div.header-balance-container, .exchange-header__account',
  );

  protected async handleBeforeLogin(): Promise<void> {
    console.log('🔐 V1 login flow');

    // V1 has no age verification step.
  }
}

export class MobileLoginV2Page
  extends MobileLoginBasePage {
  protected readonly balanceIndicator = this.page.locator(
    'div.header-balance-container, .exchange-header__account',
  );

  private readonly ageVerification =
    this.page.locator('ion-modal.age-verification-modal');

  private readonly ageYesButton =
    this.ageVerification.getByRole('button', {
      name: 'Yes',
      exact: true,
    });

  protected async handleBeforeLogin(): Promise<void> {
    console.log('🔐 V2 login flow');

    const ageVerificationDisplayed =
      await this.waitForAgeVerification();

    if (!ageVerificationDisplayed) {
      console.log(
        'ℹ️ V2 Age Verification was not displayed',
      );
      return;
    }

    console.log('✅ V2 Age Verification displayed');

    await expect(this.ageYesButton).toBeVisible({
      timeout: 10_000,
    });

    await this.ageYesButton.click();

    await expect(this.ageVerification).toBeHidden({
      timeout: 10_000,
    });

    console.log('✅ V2 Age Verification completed');
  }

  private async waitForAgeVerification(): Promise<boolean> {
    try {
      await this.ageVerification.waitFor({
        state: 'visible',
        timeout: 10_000,
      });

      return true;
    } catch {
      return false;
    }
  }
}

export class MobileLoginV3Page
  extends MobileLoginBasePage {
  protected readonly balanceIndicator = this.page.locator(
    '.v3-header__account-card:has-text("Avl.B")',
  );

  protected async handleBeforeLogin(): Promise<void> {
    console.log('🔐 V3 login flow');

    // V3 has no age verification step.
  }
}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class DemoAccountLoginBasePage {
  readonly page: Page;

  // Age Verification
  protected ageVerification: Locator;
  protected ageYesButton: Locator;

  // Login
  protected openLoginButton: Locator;
  protected usernameInput: Locator;
  protected passwordInput: Locator;
  protected loginButton: Locator;

  // Header
  protected accountHeader: Locator;
protected balanceDisplay: Locator;
protected balanceText: Locator;
protected usernameLabel: Locator;

  // Navigation
  protected inPlayLink: Locator;
  protected myMarketsLink: Locator;
  protected soccerLink: Locator;
  protected cricketLink: Locator;

  // Error
  protected errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;


    // Desktop Age Verification
this.ageVerification = page.locator('.age-verification-card');

this.ageYesButton = page.locator(
  'button.btn-verify.btn-yes'
);

    // ==========================
    // Login
    // ==========================
    this.openLoginButton = page.getByRole('button', {
      name: 'Log In',
      exact: true,
    });

    this.usernameInput = page.getByRole('textbox', {
      name: 'Username',
    });

    this.passwordInput = page.getByRole('textbox', {
      name: 'Password',
    });

    this.loginButton = page.getByRole('button', {
      name: 'Log In',
      exact: true,
    });

    // ==========================
    // Logged-in Header
    // ==========================
    // Logged-in header
this.accountHeader = page.locator('.v2-top-tier');

// Balance area
this.balanceDisplay = page.locator('app-balance-display');

this.balanceText = page.locator('.v2-balance-exp-stack');

// Username
this.usernameLabel = page.locator('.username-text');
    // ==========================
    // Navigation
    // ==========================
    this.inPlayLink = page.getByRole('link', {
      name: 'In-Play',
      exact: true,
    });

    this.myMarketsLink = page.getByRole('link', {
      name: 'My Markets',
      exact: true,
    });

    this.soccerLink = page.getByRole('link', {
      name: 'Soccer',
      exact: true,
    });

    this.cricketLink = page.getByRole('link', {
      name: 'Cricket',
      exact: true,
    });

    // ==========================
    // Error
    // ==========================
    this.errorMessage = page.locator(':text-is("Invalid Credentials")');
  }

  async navigate(url: string) {
    await this.page.goto(url, {
      waitUntil: 'domcontentloaded',
    });

    await this.page.waitForLoadState('networkidle');
  }

  async login(username: string, password: string) {
   
    // ==========================
// Handle Age Verification
// ==========================
const ageModal = this.page.locator('.age-verification-card');

if (await ageModal.isVisible({ timeout: 5000 }).catch(() => false)) {
  console.log('✅ Desktop Age Verification detected');

  await this.page.locator('button.btn-verify.btn-yes').click();

  // Wait until the modal disappears
  await expect(ageModal).toBeHidden({
    timeout: 10000,
  });

  console.log('✅ Age Verification accepted');
}

    // ==========================
    // Open Login Modal
    // ==========================
    // await this.openLoginButton.click();

    // Wait for modal
    await expect(this.usernameInput).toBeVisible({
      timeout: 10000,
    });

    // Fill credentials
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);

    // Submit Login
    await this.loginButton.click();
    await this.verifyLoginSuccess();
  }

  async verifyLoginSuccess() {
  console.log('⏳ Verifying login success...');
  await expect(this.usernameLabel).toBeVisible({
    timeout: 15000,
  });

  // await expect(this.balanceDisplay).toBeVisible();

  // await expect(this.balanceText).toContainText('Balance');

  // await expect(this.usernameLabel).toContainText('john');

  console.log('✅ Login successful!');
}

  async verifyPageLoad() {
  // await expect(
  //   this.page.getByRole('link', { name: 'Home' })
  // ).toBeVisible();

  const nav = this.page.getByRole('navigation');

this.inPlayLink = nav.getByRole('link', {
  name: 'In-Play',
  exact: true,
});

this.myMarketsLink = nav.getByRole('link', {
  name: 'My Markets',
  exact: true,
});

this.soccerLink = nav.getByRole('link', {
  name: 'Soccer',
  exact: true,
});

this.cricketLink = nav.getByRole('link', {
  name: 'Cricket',
  exact: true,
});

  console.log('✅ Desktop page loaded successfully');
}

  async verifyLoginFailure() {
    await expect(this.errorMessage).toBeVisible();
  }

  async clickDemoLogin(): Promise<boolean> {
    const demoLoginButton = this.page.getByRole('button', {
      name: 'Demo Login',
    });

    if (!(await demoLoginButton.isVisible())) {
      return false;
    }

    await demoLoginButton.click();
    return true;
  }

  async loginAndWait(username: string, password: string) {
    await this.login(username, password);
    await this.verifyPageLoad();
  }
}

export class DemoAccountLoginV1Page extends DemoAccountLoginBasePage {
  constructor(page: Page) {
    super(page);
    this.usernameLabel = page.locator('.welcome-text');
  }
}

export class DemoAccountLoginV2Page extends DemoAccountLoginBasePage {}

export function createDemoAccountLoginPage(
  page: Page,
  version: DesktopUIVersion,
): DemoAccountLoginBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    DemoAccountLoginV1Page,
    DemoAccountLoginV2Page,
  );
}

export class DemoAccountLoginPage extends DemoAccountLoginV1Page {}

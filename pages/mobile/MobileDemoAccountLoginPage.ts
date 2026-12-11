import { Page, Locator, expect } from '@playwright/test';

export class MobileDemoAccountLoginPage {
  readonly page: Page;

  // Age Verification
  private ageVerification: Locator;
  private ageYesButton: Locator;

  // Login popup
  private openLoginButton: Locator;
  private usernameInput: Locator;
  private passwordInput: Locator;
  private loginButton: Locator;

  // Home page
  private homePageIdentifier: Locator;
  private myMarketsTab: Locator;
  private cricketTab: Locator;
  private inPlayTab: Locator;
  private mobileMenu: Locator;
  private balanceHeader: Locator;

  private errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    // ---------- Age Verification ----------
    this.ageVerification = page.locator(
      'ion-modal.age-verification-modal',
    );
    this.ageYesButton = this.ageVerification.getByRole('button', {
      name: 'Yes',
      exact: true,
    });

    // ---------- Open Login Modal ----------
    this.openLoginButton = page.getByRole('button', {
      name: 'Login',
      exact: true,
    });

    // ---------- Login Modal ----------
    this.usernameInput = page.getByRole('textbox', {
      name: 'Username',
    });

    this.passwordInput = page.getByRole('textbox', {
      name: /Password/i,
    });

    // this.loginButton = page.locator('ion-button.main-login-btn');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });

    // ---------- Home ----------
    this.homePageIdentifier = page.locator('#tab-button-home');

    this.myMarketsTab = page.getByRole('tab', {
      name: 'My Markets',
    });

    this.cricketTab = page.getByRole('tab', {
      name: 'Cricket tab',
    });

    this.inPlayTab = page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });

    this.mobileMenu = page.getByRole('button', {
      name: 'menu',
    });
   this.balanceHeader = page.locator('.exchange-header__account');

    this.errorMessage = page.locator(':text-is("Invalid Credentials")');
  }

  async navigate(url: string) {
    await this.page.goto(url, {
      waitUntil: 'domcontentloaded',
    });

    // Wait for page to stabilize
    await this.page.waitForLoadState('networkidle');
  }

  async login(username: string, password: string) {

    // Handle Age Verification if displayed
    if (await this.ageVerification.isVisible().catch(() => false)) {
      console.log('✅ Age Verification displayed');

      await this.ageYesButton.click();

      await expect(this.ageVerification).toBeHidden({
        timeout: 10000,
      });
    }

    // Open Login popup
    await this.openLoginButton.click();

    // Fill credentials
    await expect(this.usernameInput).toBeVisible();

    await this.usernameInput.fill(username);

    await this.passwordInput.fill(password);

    // Submit Login
    await this.loginButton.click();
  }

 
  async verifyLoginSuccess() {
  await expect(
    this.page.getByRole('button', { name: /^In[- ]Play(?:\s+\d+)?$/i })
  ).toBeVisible({
    timeout: 30000,
  });

  await expect(
    this.page.getByRole('tab', { name: 'Cricket tab' })
  ).toBeVisible({
    timeout: 30000,
  });

  console.log('✅ Login successful');
}

 async verifyPageLoad() {
  await this.page.waitForLoadState('networkidle');

  // // Logged-in header
  // await expect(this.balanceHeader).toBeVisible({
  //   timeout: 30000,
  // });

  // Main navigation
  await expect(
    this.page.getByRole('button', { name: /^In[- ]Play(?:\s+\d+)?$/i })
  ).toBeVisible();

  await expect(
    this.page.getByRole('tab', { name: 'Cricket tab' })
  ).toBeVisible();

  await expect(
    this.page.getByRole('button', { name: 'menu', exact: true })
  ).toBeVisible();

  console.log('✅ Mobile home page loaded successfully');
}

  async verifyLoginFailure() {
    await expect(this.errorMessage).toBeVisible();
  }

  async loginAndWait(username: string, password: string) {
    await this.login(username, password);
    await this.verifyLoginSuccess();
  }

  async clickDemoLogin() {
    // await this.page
    //   .getByRole('button', { name: 'Demo Login' })
    //   .click();

       // Handle Age Verification if displayed
    if (await this.ageVerification.isVisible().catch(() => false)) {
      console.log('✅ Age Verification displayed');

      await this.ageYesButton.click();

      await expect(this.ageVerification).toBeHidden({
        timeout: 10000,
      });
    }
     this.mobileMenu = this.page.getByRole('button', {
      name: 'menu',
    });
  }

}
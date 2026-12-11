import { Page, Locator } from '@playwright/test';

export class MobileHomePage {
  readonly page: Page;

  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  readonly demoLoginText: Locator;
  readonly registerText: Locator;
  readonly balanceSection: Locator;
  readonly sportsTabs: Locator;
  readonly homeTab: Locator;
  // readonly myBets: Locator;
  readonly inPlay: Locator;
  readonly cricketTab: Locator;
  readonly mobileMenu: Locator;
  readonly bottomMenu: Locator;
  readonly navigateMenu: Locator;

  constructor(page: Page) {
    this.page = page;

    // ✅ Inputs (based on formcontrolname → VERY STABLE)
    this.bottomMenu = this.page.locator('ion-menu-button');
    this.navigateMenu = this.page.locator('ion-menu-button');
    this.usernameInput = page.locator('input[formcontrolname="username"]');
    this.passwordInput = page.locator('input[formcontrolname="password"]');

    // ✅ Button (better than role for Ionic sometimes)
    this.loginButton = page.locator('ion-button.main-login-btn');

    // ✅ Text components
    // this.demoLoginText = page.getByText(/Demo Login/i);
    this.demoLoginText = page.getByRole('button', { name: 'Login' })
    // this.registerText = page.getByText(/Don't have an account/i);
    this.registerText = page.getByRole('button', { name: 'Register' })

    
    // ✅ Balance (Avl / Exp)
    this.balanceSection = page.locator(
      'div.header-balance-container, .exchange-header__account',
    );

    // ✅ Sports tabs
    // this.sportsTabs = page.getByText(/Cricket|Soccer|Tennis/i);
    this.sportsTabs = page.getByText('Cricket Soccer Tennis Horse');
    // Main navigation
      
        this.inPlay = this.page.getByRole('button', { name: /^In[- ]Play(?:\s+\d+)?$/i });
    
     
        this.cricketTab= this.page.getByRole('tab', { name: 'Cricket tab' });

    // ✅ Home tab
    this.homeTab = page.getByRole("tab", { name: "Home" });

    //  this.mobileMenu = page.getByRole('button', {
    //   name: 'menu',
    // });
    this.mobileMenu = this.page.locator('ion-menu-button');

    // ✅ My Bets
    // this.myBets = page.getByText("My Bets");
  }
}

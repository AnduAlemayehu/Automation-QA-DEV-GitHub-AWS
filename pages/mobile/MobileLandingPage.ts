import { expect, Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileLandingPageBase {
  readonly page: Page;

  // Common landing-page components
  readonly loginButton: Locator;
  readonly registerButton: Locator;
  protected readonly searchInput: Locator;

  readonly menuButton: Locator;

  // Bottom navigation
  readonly homeTab: Locator;
  readonly myMarketsTab: Locator;
  readonly casinoTab: Locator;
  readonly myBetsTab: Locator;

  constructor(page: Page) {
    this.page = page;

    this.loginButton = this.getLoginButton();

    this.registerButton = this.getRegisterButton();

    this.searchInput = page.getByPlaceholder(
      'Find team, markets, events',
    );

    this.menuButton = this.getMenuButton();

    this.homeTab = page.locator('#tab-button-home');

    this.myMarketsTab = page.locator(
      '#tab-button-my-markets',
    );

    this.casinoTab = page.locator(
      'ion-tab-button',
    ).filter({
      hasText: 'Casino',
    });

    this.myBetsTab = page.locator(
      '#tab-button-my-bets',
    );
  }

  // ============================================
  // Version-specific locators
  // ============================================

  protected abstract getLoginButton(): Locator;

  protected abstract getRegisterButton(): Locator;

  protected abstract getMenuButton(): Locator;

  // ============================================
  // Initial Landing Page Validation
  // ============================================

  async verifyInitialLandingPageComponents(): Promise<void> {
    console.log(
      '🔍 Validating initial landing page components...',
    );

    await Promise.all([
      expect(this.loginButton).toBeVisible({
        timeout: 30_000,
      }),

    
      expect(this.searchInput).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.menuButton).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.homeTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.myMarketsTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.casinoTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.myBetsTab).toBeVisible({
        timeout: 30_000,
      }),
    ]);

    console.log('✅ Login visible');

    console.log('✅ Search input visible');
    console.log('✅ Menu button visible');
    console.log('✅ Home tab visible');
    console.log('✅ My Markets tab visible');
    console.log('✅ Casino tab visible');
    console.log('✅ My Bets tab visible');
  }
}

// export type MobileVersion = 'v1' | 'v2';

export class MobileLandingPageFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileLandingPageBase {
    switch (version) {
      case 'v1':
        console.log(
          '🔧 Using Mobile Landing Page V1 POM',
        );

        return new MobileLandingPageV1(page);

      case 'v2':
        console.log(
          '🔧 Using Mobile Landing Page V2 POM',
        );

        return new MobileLandingPageV2(page);

      case 'v3':
        return new MobileLandingPageV2(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`,
        );
    }
  }
}

export class MobileLandingPageV1 extends MobileLandingPageBase {
  constructor(page: Page) {
    super(page);
  }

  protected getLoginButton(): Locator {
    return this.page.getByRole('button', {
      name: 'Login',
      exact: true,
    });
  }

  protected getRegisterButton(): Locator {
    return this.page.getByRole('button', {
      name: 'Register',
      exact: true,
    });
  }

  protected getMenuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

export class MobileLandingPageV2 extends MobileLandingPageBase {
  public readonly loginButton: Locator;
  public readonly registerButton: Locator;
  public readonly menuButton: Locator;
  public readonly searchInput: Locator;
  public readonly openMenuButton: Locator;

  // ==========================================
  // V2 AGE VERIFICATION
  // ==========================================

  private readonly ageVerification: Locator;
  private readonly ageYesButton: Locator;

  constructor(page: Page) {
    super(page);

    // ==========================================
    // V2 PUBLIC LANDING PAGE
    // ==========================================

    this.loginButton = page.getByRole('button', {
      name: 'Login',
      exact: true,
    });

    this.registerButton = page.getByRole('button', {
      name: 'Register',
      exact: true,
    });

    // ==========================================
    // V2 HEADER MENU
    // ==========================================

    this.menuButton = page.locator('ion-menu-button');

    // ==========================================
    // V2 SEARCH
    // ==========================================

    this.searchInput = page.locator(
      'input.exchange-header__search',
    );

    // ==========================================
    // V2 COMPACT MENU
    // ==========================================

    this.openMenuButton = page.locator('ion-menu-button');

    // ==========================================
    // AGE VERIFICATION
    // ==========================================

    this.ageVerification = page.locator(
      'ion-modal.age-verification-modal',
    );

    this.ageYesButton = this.ageVerification.getByRole('button', {
      name: 'Yes',
      exact: true,
    });
  }

  // ==========================================
  // GETTERS
  // ==========================================

  getLoginButton(): Locator {
    return this.loginButton;
  }

  getRegisterButton(): Locator {
    return this.registerButton;
  }

  getMenuButton(): Locator {
    return this.menuButton;
  }

  getSearchInput(): Locator {
    return this.searchInput;
  }

  getOpenMenuButton(): Locator {
    return this.openMenuButton;
  }

  // ==========================================
  // HANDLE V2 AGE VERIFICATION
  // ==========================================

  async handleBeforeLogin(): Promise<void> {
    console.log('🔐 Handling V2 pre-login state...');

    /*
     * Give the application time to render the
     * age verification modal.
     *
     * We wait for either:
     *   1. Age Verification
     *   2. Login button
     *
     * If Age Verification appears -> click Yes.
     * If Login appears first -> continue normally.
     */

    try {
      await Promise.race([
        this.ageVerification.waitFor({
          state: 'visible',
          timeout: 10_000,
        }),

        this.loginButton.waitFor({
          state: 'visible',
          timeout: 10_000,
        }),
      ]);
    } catch {
      console.log(
        '⚠️ Neither Age Verification nor Login appeared within 10s',
      );
    }

    // ------------------------------------------
    // CHECK AGE VERIFICATION
    // ------------------------------------------

    const ageVerificationVisible =
      await this.ageVerification.isVisible().catch(() => false);

    if (ageVerificationVisible) {
      console.log(
        '✅ V2 Age Verification displayed',
      );

      // Make sure Yes button is available
      await expect(this.ageYesButton).toBeVisible({
        timeout: 30_000,
      });

      console.log(
        '🔘 Clicking Age Verification: Yes',
      );

      await this.ageYesButton.click();

      // Wait until modal disappears
      await expect(this.ageVerification).toBeHidden({
        timeout: 30_000,
      });

      console.log(
        '✅ V2 Age Verification completed',
      );

      // Give Angular/Ionic a moment to finish
      // rendering the landing page after modal closes.
      await this.page.waitForLoadState('domcontentloaded').catch(
        () => {},
      );
    } else {
      console.log(
        'ℹ️ V2 Age Verification not displayed',
      );
    }
  }

  // ==========================================
  // V2 LANDING PAGE VALIDATION
  // ==========================================

  async verifyInitialLandingPageComponents(): Promise<void> {
    // ==========================================
    // IMPORTANT:
    // Handle age verification FIRST
    // ==========================================

    // await this.handleBeforeLogin();

    console.log(
      '🔍 Validating V2 initial landing page components...',
    );

    const startTime = Date.now();

    // ------------------------------------------
    // Authenticated landing page components
    // ------------------------------------------

    await Promise.all([
      expect(
        this.page.locator(
          'div.header-balance-container, .exchange-header__account',
        ),
      ).toBeVisible({
        timeout: 30_000,
      }),

      // expect(this.registerButton).toBeVisible({
      //   timeout: 30_000,
      // }),

      expect(this.searchInput).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.menuButton).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.openMenuButton).toBeVisible({
        timeout: 30_000,
      }),
    ]);

    console.log(
      '✅ V2 public landing components loaded',
    );

    // ------------------------------------------
    // OPEN COMPACT MENU
    // ------------------------------------------

    console.log(
      '🔽 Opening V2 compact menu...',
    );

    /*
     * Make absolutely sure the age verification
     * overlay is gone before clicking the menu.
     */
    const ageStillVisible =
      await this.ageVerification.isVisible().catch(() => false);

    if (ageStillVisible) {
      console.log(
        '⚠️ Age Verification still visible - handling again...',
      );

      await this.handleBeforeLogin();
    }

    await expect(this.openMenuButton).toBeVisible({
      timeout: 10_000,
    });

    await expect(this.openMenuButton).toBeEnabled({
      timeout: 10_000,
    });

    await this.openMenuButton.click();

    // ------------------------------------------
    // WAIT FOR MENU TO OPEN
    // ------------------------------------------

   
    // ------------------------------------------
    // BOTTOM NAVIGATION
    // ------------------------------------------

    console.log(
      '🔍 Validating V2 bottom navigation components...',
    );

    await Promise.all([
      expect(this.homeTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.myMarketsTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.casinoTab).toBeVisible({
        timeout: 30_000,
      }),

      expect(this.myBetsTab).toBeVisible({
        timeout: 30_000,
      }),
    ]);

    console.log(
      '✅ V2 bottom navigation components loaded',
    );

    // ------------------------------------------
    // PERFORMANCE
    // ------------------------------------------

    const loadTime = Date.now() - startTime;

    console.log(
      `📱⏱ Mobile V2 UI Ready Time: ` +
        `${(loadTime / 1000).toFixed(3)} s`,
    );

    this.validatePerformance(loadTime);
  }

  // ==========================================
  // PERFORMANCE VALIDATION
  // ==========================================

  validatePerformance(loadTime: number): void {
    const maxExpectedTime = 1500;

    if (loadTime > maxExpectedTime) {
      console.warn(
        `⚠️ Please address performance issue! ` +
          `Expected <= 1.5s but took ` +
          `${(loadTime / 1000).toFixed(3)} s`,
      );
    } else {
      console.log(
        `✅ Mobile V2 landing page performance is within target: ` +
          `${(loadTime / 1000).toFixed(3)} s`,
      );
    }
  }
}

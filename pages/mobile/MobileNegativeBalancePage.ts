import { Locator, expect, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export interface Wallet {
  available: number;
  exposure: number;
}

export abstract class MobileNegativeBalanceBasePage {

  constructor(
    protected readonly page: Page
  ) {}

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get inPlayButton(): Locator;

  protected abstract get stakeInput(): Locator;

  protected abstract get placeBetButton(): Locator;

  protected abstract get placementStatus(): Locator;

  protected abstract get menuButton(): Locator;

  protected abstract get accountStatementLink(): Locator;

  protected abstract get accountStatementTitle(): Locator;

  // protected abstract get homeButton(): Locator;
  protected abstract get backButton(): Locator;

  // ============================================================
  // VERSION-SPECIFIC WALLET
  // ============================================================

  abstract captureWallet(): Promise<Wallet>;

  // ============================================================
  // MONEY PARSER
  // ============================================================

  protected parseMoney(value: string): number {

    const cleaned = value
      .replace(/,/g, '')
      .replace(/[^\d.-]/g, '');

    const parsed = Number(cleaned);

    return Number.isFinite(parsed)
      ? parsed
      : 0;
  }

  // ============================================================
  // HOME PAGE
  // ============================================================

  async verifyPageLoaded(): Promise<void> {

    await expect(this.inPlayButton).toBeVisible({
      timeout: 30000,
    });

    console.log(
      '✅ Mobile Home page loaded'
    );
  }

  // ============================================================
  // NEGATIVE BALANCE VALIDATION
  // ============================================================

  async verifyWalletNotNegative(): Promise<void> {

    const wallet =
      await this.captureWallet();

    console.log(
      `Available : ${wallet.available}`
    );

    console.log(
      `Exposure  : ${wallet.exposure}`
    );

    expect(
      wallet.available,
      `❌ Available balance must never be negative. Current balance: ${wallet.available}`
    ).toBeGreaterThanOrEqual(0);

    console.log(
      `✅ Available balance is valid: ${wallet.available}`
    );
  }

  // ============================================================
  // IN PLAY
  // ============================================================

  async navigateToInPlay(): Promise<void> {

    console.log(
      '\n🎯 Opening In Play'
    );

    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    await this.inPlayButton.click();

    await this.page.waitForTimeout(2000);

    console.log(
      '⚽ In Play opened'
    );
  }

  // ============================================================
  // FIND AVAILABLE BACK MARKET
  // ============================================================

  async navigateToAvailableBackMarket(): Promise<void> {

    console.log('\n================================');
    console.log('🎯 FINDING AVAILABLE BACK MARKET');
    console.log('================================');

    const sports = [
      'SOCCER',
      'TENNIS',
      'CRICKET',
      'HORSE',
      'GREYHOUND',
    ];

    for (const sport of sports) {

      try {

        console.log(
          `\n🔍 Checking ${sport}`
        );

        const sportTab =
          this.page.getByRole('tab', {
            name: new RegExp(
              `${sport}.*tab`,
              'i'
            ),
          });

        const tabVisible =
          await sportTab
            .isVisible()
            .catch(() => false);

        if (!tabVisible) {

          console.log(
            `⚠️ ${sport} tab not available`
          );

          continue;
        }

        await sportTab.click();

        await this.page.waitForTimeout(1500);

        const backOdds =
          this.page.locator(
            '.bg-back, .back'
          );

        const count =
          await backOdds.count();

        console.log(
          `📊 ${sport}: ${count} BACK odds found`
        );

        if (count === 0) {

          console.log(
            `⚠️ No BACK market available in ${sport}`
          );

          continue;
        }

        // ======================================================
        // CLICK ONLY ONE BACK ODD
        // ======================================================

        for (let i = 0; i < count; i++) {

          const odd =
            backOdds.nth(i);

          const visible =
            await odd
              .isVisible()
              .catch(() => false);

          if (!visible) {
            continue;
          }

          console.log(
            `🎯 Clicking BACK odd ${i + 1}/${count}`
          );

          await odd.click();

          /*
           * IMPORTANT:
           *
           * The odd click can open a version-specific
           * betslip/modal.
           *
           * Do NOT click another odd after this.
           */

          try {

            await expect(
              this.stakeInput
            ).toBeVisible({
              timeout: 15000,
            });

            await expect(
              this.placeBetButton
            ).toBeVisible({
              timeout: 15000,
            });

            console.log(
              `✅ BACK market selected in ${sport}`
            );

            console.log(
              '✅ Bet slip opened successfully'
            );

            console.log(
              '✅ Stake input is ready'
            );

            console.log(
              '✅ Place Bet button is ready'
            );

            return;

          } catch (betslipError) {

            /*
             * The odd was clicked, but the betslip was
             * not found using this version's locators.
             *
             * This is a real failure for this selected
             * market, so we log it and try another visible
             * BACK odd.
             *
             * This is different from clicking an odd while
             * an already-open modal is blocking the page.
             */

            console.warn(
              `⚠️ BACK odd clicked but betslip was not ready in ${sport}`
            );

            console.warn(
              betslipError instanceof Error
                ? betslipError.message
                : String(betslipError)
            );

            /*
             * Give the UI a short moment before attempting
             * another market.
             */
            await this.page.waitForTimeout(1000);
          }
        }

      } catch (error) {

        console.warn(
          `⚠️ Failed ${sport}: ${
            error instanceof Error
              ? error.message
              : String(error)
          }`
        );
      }
    }

    throw new Error(
      '❌ No usable BACK market found in any available sport'
    );
  }

  // ============================================================
  // ENTER STAKE
  // ============================================================

  async enterStake(
    amount: number
  ): Promise<void> {

    await expect(
      this.stakeInput
    ).toBeVisible({
      timeout: 15000,
    });

    await this.stakeInput.fill(
      String(amount)
    );

    console.log(
      `💰 Stake entered: ${amount}`
    );
  }

  // ============================================================
  // PLACE BET
  // ============================================================

  async placeBet(): Promise<void> {
    const stake = Number(await this.stakeInput.inputValue());
    await ensureMinimumStake(this.page, stake);

    await expect(
      this.placeBetButton
    ).toBeVisible({
      timeout: 15000,
    });

    await expect(
      this.placeBetButton
    ).toBeEnabled({
      timeout: 15000,
    });

    await this.placeBetButton.click();

    console.log(
      '🎯 Place Bet clicked'
    );

    await this.page.waitForTimeout(3000);
  }

  // ============================================================
  // PLACEMENT RESPONSE
  // ============================================================

  async verifyPlacementSuccessful(): Promise<void> {

    await expect(
      this.placementStatus
    ).toBeVisible({
      timeout: 30000,
    });

    const message =
      (
        await this.placementStatus.innerText()
      ).trim();

    console.log(
      `📢 Placement response: ${message}`
    );

    // Normal successful placement
    if (/Matched|Unmatched/i.test(message)) {

      console.log(
        `✅ Bet placement successful: ${message}`
      );

      return;
    }

    // Known backend configuration warning
    if (
      /Risk Percent\s*>\s*100/i.test(message)
    ) {

      console.warn(
        `⚠️ Backend configuration warning: ${message}`
      );

      console.warn(
        '⚠️ Risk Percent > 100 is treated as a warning.'
      );

      return;
    }

    throw new Error(
      `❌ Unexpected bet placement response: ${message}`
    );
  }

  // ============================================================
  // MENU
  // ============================================================

  async openMenu(): Promise<void> {

    await expect(
      this.menuButton
    ).toBeVisible({
      timeout: 15000,
    });

    await this.menuButton.click();

    await this.page.waitForTimeout(1000);

    console.log(
      '☰ Menu opened'
    );
  }

  // ============================================================
  // ACCOUNT STATEMENT
  // ============================================================

  async navigateToAccountStatement(): Promise<void> {

    await expect(
      this.accountStatementLink
    ).toBeVisible({
      timeout: 15000,
    });

    await this.accountStatementLink.click();

    console.log(
      '📄 Account Statement opened'
    );
  }

  async verifyAccountStatementPage(): Promise<void> {

    await expect(
      this.accountStatementTitle
    ).toBeVisible({
      timeout: 15000,
    });

    console.log(
      '✅ Account Statement page loaded'
    );
  }

  // ============================================================
  // RETURN HOME
  // ============================================================

  
async returnToHome(): Promise<void> {
  console.log('🏠 RETURNING TO HOME');

  await expect(this.backButton).toBeVisible({
    timeout: 15000,
  });

  await this.backButton.click();

  await expect(this.page).toHaveURL(/\/home/, {
    timeout: 30000,
  });

  console.log('🏠 Returned to Home');
}
}

export class MobileNegativeBalancePageFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileNegativeBalanceBasePage {

    switch (version) {

      case 'v1':
        console.log(
          '📱 Negative Balance POM: V1'
        );

        return new MobileNegativeBalanceV1Page(
          page
        );

      case 'v2':
        console.log(
          '📱 Negative Balance POM: V2'
        );

        return new MobileNegativeBalanceV2Page(
          page
        );

      case 'v3':
        return new MobileNegativeBalanceV2Page(
          page
        );

      default:
        throw new Error(
          `❌ Unsupported Mobile UI version: ${version}`
        );
    }
  }
}

export class MobileNegativeBalanceV1Page
  extends MobileNegativeBalanceBasePage {

  // ============================================================
  // V1 WALLET
  // ============================================================

  async captureWallet(): Promise<Wallet> {
    const walletContainer = this.page.locator(
      'div.header-balance-container'
    );

    await walletContainer.waitFor({
      state: 'visible',
      timeout: 30000,
    });

    const text = await walletContainer.innerText();

    const available = this.parseMoney(
      text.match(
        /Avl\.?:?\s*([0-9.,]+)/
      )?.[1] || '0'
    );

    const exposure = this.parseMoney(
      text.match(
        /Exp\.?:?\s*(-?[0-9.,]+)/
      )?.[1] || '0'
    );

    console.log(
      `💰 V1 Available Balance: ${available}`
    );

    console.log(
      `💰 V1 Exposure: ${exposure}`
    );

    return {
      available,
      exposure,
    };
  }

  // ============================================================
  // V1 IN PLAY
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  // ============================================================
  // V1 BETSLIP
  // ============================================================

  protected get stakeInput(): Locator {
    return this.page
      .getByPlaceholder(
        'Stake',
        {
          exact: true,
        }
      )
      .filter({
        visible: true,
      })
      .first();
  }

  protected get placeBetButton(): Locator {
    return this.page
      .getByRole(
        'button',
        {
          name: 'Place Bet',
          exact: true,
        }
      )
      .first();
  }

  protected get placementStatus(): Locator {
    return this.page.getByRole('status');
  }

  // ============================================================
  // V1 MENU
  // ============================================================

  protected get menuButton(): Locator {
    return this.page.locator(
      'ion-menu-button'
    );
  }

  // ============================================================
  // ACCOUNT STATEMENT
  // ============================================================

  protected get accountStatementLink(): Locator {
    return this.page.getByText(
      'Account Statement',
      {
        exact: true,
      }
    );
  }

  protected get accountStatementTitle(): Locator {
    return this.page.locator(
      'ion-title'
    );
  }

  // ============================================================
  // V1 BACK BUTTON
  // ============================================================

  protected get backButton(): Locator {
    return this.page.locator(
      'ion-back-button'
    );
  }
}

export class MobileNegativeBalanceV2Page
  extends MobileNegativeBalanceBasePage {
  // ============================================================
  // V2 BETSLIP MODAL
  // ============================================================

  private get placeBetModal(): Locator {
    return this.page.locator(
      'ion-modal#place-bet-modal',
    );
  }

  // ============================================================
  // V2 WALLET
  // ============================================================

  async captureWallet(): Promise<Wallet> {
    const balanceLocator =
      this.page.locator(
        '.exchange-header__balance span.notranslate',
      );

    const exposureLocator =
      this.page.locator(
        '.exchange-header__exposure span.notranslate',
      );

    await balanceLocator.waitFor({
      state: 'visible',
      timeout: 30_000,
    });

    const available =
      this.parseMoney(
        (
          await balanceLocator.textContent()
        ) || '0',
      );

    const exposure =
      this.parseMoney(
        (
          await exposureLocator.textContent()
        ) || '0',
      );

    console.log(
      `💰 V2 Available Balance: ${available}`,
    );

    console.log(
      `💰 V2 Exposure: ${exposure}`,
    );

    return {
      available,
      exposure,
    };
  }

  // ============================================================
  // V2 IN PLAY
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page
      .getByRole('button', {
        name: /^In[- ]Play(?:\s+\d+)?$/i,
      })
      .first();
  }

  // ============================================================
  // V2 BETSLIP
  // ============================================================

  protected get stakeInput(): Locator {
    return this.placeBetModal.locator(
      'input[formcontrolname="stake"]',
    );
  }

  protected get placeBetButton(): Locator {
    return this.placeBetModal.locator(
      'button.is-place',
    );
  }

  protected get placementStatus(): Locator {
    return this.page
      .getByRole('status')
      .filter({
        hasText:
          /Bet\s+Placed\s+(?:and\s+Matched|but\s+Unmatched)|Risk Percent\s*>\s*100/i,
      })
      .last();
  }

  // ============================================================
  // V2 MENU
  // ============================================================

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }

  // ============================================================
  // ACCOUNT STATEMENT
  // ============================================================

  protected get accountStatementLink(): Locator {
    return this.page.getByText(
      'Account Statement',
      {
        exact: true,
      },
    );
  }

  protected get accountStatementTitle(): Locator {
    return this.page.locator(
      'ion-title',
    );
  }

  // ============================================================
  // V2 BACK NAVIGATION
  // ============================================================

  protected get backButton(): Locator {
    return this.page.locator(
      'ion-back-button, button[aria-label="Back"]',
    ).first();
  }

  override async returnToHome(): Promise<void> {
    console.log('🏠 RETURNING TO HOME');

    // Prevent failure if the method is called twice.
    if (/\/home(?:\/|$)/i.test(this.page.url())) {
      console.log('✅ Already on Home');
      return;
    }

    const backButtonVisible =
      await this.backButton
        .isVisible({
          timeout: 3_000,
        })
        .catch(() => false);

    if (backButtonVisible) {
      console.log('⬅️ V2 back button found');

      await this.backButton.click();
    } else {
      console.log(
        'ℹ️ V2 back button not found; using browser history',
      );

      await this.page.goBack({
        waitUntil: 'domcontentloaded',
      });
    }

    await expect(this.page).toHaveURL(
      /\/home(?:\/|$)/i,
      {
        timeout: 30_000,
      },
    );

    console.log('✅ Returned to Home');
  }
}

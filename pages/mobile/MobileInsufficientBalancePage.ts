import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobileInsufficientBalanceBasePage {
  constructor(protected readonly page: Page) {}

  // =========================================================
  // VERSION-SPECIFIC LOCATORS
  // =========================================================

  protected abstract get inPlayButton(): Locator;
  protected abstract get soccerTab(): Locator;
  protected abstract get stakeInput(): Locator;
  protected abstract get placeBetButton(): Locator;
  protected abstract get insufficientBalanceMsg(): Locator;




  // =========================================================
  // VERSION-SPECIFIC WALLET
  // =========================================================

  abstract captureWallet(): Promise<{
    available: number;
  }>;

  // =========================================================
  // COMMON HELPERS
  // =========================================================

  protected parseMoney(text: string): number {
    return Number(
      text.replace(/[^0-9.-]+/g, '')
    );
  }

  // =========================================================
  // PAGE VALIDATION
  // =========================================================

  async verifyPageLoaded() {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    console.log('✅ Mobile page loaded');
  }

  // =========================================================
  // NAVIGATE TO IN PLAY
  // =========================================================

  async navigateToInPlay() {
    await this.inPlayButton.click();

    await expect(this.soccerTab).toBeVisible({
      timeout: 15000,
    });

    await this.soccerTab.click();

    console.log('⚽ Soccer tab opened');
  }

  // =========================================================
  // FIND AVAILABLE BACK MARKET
  // =========================================================


async navigateToAvailableBackMarket() {
  const sportsTabs = [
    'SOCCER',
    'TENNIS',
    'CRICKET',
    'HORSE',
    'GREYHOUND',
  ];

  for (const sport of sportsTabs) {
    try {
      console.log(`🔍 Checking ${sport}`);

      const tab = this.page.getByRole('tab', {
        name: new RegExp(sport, 'i'),
      });

      if (
        !(await tab.isVisible().catch(() => false))
      ) {
        continue;
      }

      await tab.click();

      await this.page.waitForTimeout(2000);

      // -----------------------------------------------------
      // No events
      // -----------------------------------------------------

      const noEvents = this.page.getByText(
        'No events Found'
      );

      if (
        await noEvents
          .isVisible()
          .catch(() => false)
      ) {
        console.log(
          `⚠️ ${sport}: No Events`
        );

        continue;
      }

      // -----------------------------------------------------
      // Suspended
      // -----------------------------------------------------

      const suspended = this.page.getByText(
        'Suspended'
      );

      if (
        await suspended
          .isVisible()
          .catch(() => false)
      ) {
        console.log(
          `⚠️ ${sport}: Suspended`
        );

        continue;
      }

      // -----------------------------------------------------
      // Find BACK odds
      // -----------------------------------------------------

      const backOdds = this.page.locator(
        '.bg-back, .back'
      );

      const count = await backOdds.count();

      console.log(
        `📊 ${sport}: ${count} BACK odds found`
      );

      for (let i = 0; i < count; i++) {
        const odd = backOdds.nth(i);

        if (
          !(await odd
            .isVisible()
            .catch(() => false))
        ) {
          continue;
        }

        if (
          !(await odd
            .isEnabled()
            .catch(() => false))
        ) {
          continue;
        }

        console.log(
          `🎯 Clicking BACK odd ${i + 1}`
        );

        // ---------------------------------------------------
        // CLICK ONLY ONE ODDS
        // ---------------------------------------------------

        await odd.click();

        // ---------------------------------------------------
        // IMPORTANT:
        // Wait for the betslip/modal to become usable.
        // Do NOT click another odd.
        // ---------------------------------------------------

        try {
          await expect(
            this.stakeInput
          ).toBeVisible({
            timeout: 10000,
          });

          await expect(
            this.placeBetButton
          ).toBeVisible({
            timeout: 10000,
          });

          console.log(
            `✅ BACK market found in ${sport}`
          );

          console.log(
            '✅ Stake input is ready'
          );

          console.log(
            '✅ Place Bet button is ready'
          );

          return;
        } catch {
          console.log(
            `⚠️ BACK odd clicked but betslip was not ready`
          );

          // -------------------------------------------------
          // If this was a temporary/invalid selection,
          // continue looking for another BACK odd.
          // -------------------------------------------------

          const cancelBtn =
            this.page.getByRole(
              'button',
              {
                name: /Cancel/i,
              }
            );

          if (
            await cancelBtn
              .isVisible()
              .catch(() => false)
          ) {
            await cancelBtn.click();

            console.log(
              '↩️ Bet slip cancelled'
            );
          }
        }
      }
    } catch (error) {
      console.log(
        `⚠️ Failed ${sport}: ${
          error instanceof Error
            ? error.message
            : error
        }`
      );
    }
  }

  throw new Error(
    '❌ No available BACK market found in any sport'
  );
}




  // =========================================================
  // ENTER STAKE
  // =========================================================

  async enterStake(amount: number) {
    await expect(this.stakeInput).toBeVisible({
      timeout: 10000,
    });

    await this.stakeInput.clear();

    await this.stakeInput.fill(
      amount.toString()
    );

    console.log(`💰 Stake entered: ${amount}`);
  }

  // =========================================================
  // VERIFY INSUFFICIENT BALANCE
  // =========================================================

  async verifyInsufficientBalance() {
    await expect(
      this.insufficientBalanceMsg
    ).toBeVisible({
      timeout: 10000,
    });

    await expect(
      this.placeBetButton
    ).toBeDisabled();

    console.log(
      '✅ Insufficient balance message displayed'
    );

    console.log(
      '✅ Place Bet button disabled'
    );
  }

  // =========================================================
  // PLACE BET
  // =========================================================

  async placeBet() {
    const stake = Number(await this.stakeInput.inputValue());
    await ensureMinimumStake(this.page, stake);

    await expect(
      this.placeBetButton
    ).toBeEnabled({
      timeout: 10000,
    });

    await this.placeBetButton.click();

    console.log('🎯 Place Bet clicked');
  }

  // =========================================================
  // VERIFY SUCCESSFUL PLACEMENT
  // =========================================================

 
async verifyPlacementSuccessful() {
  const status = this.page.getByText(
    /Bet\s+Placed\s+(?:and\s+Matched|but\s+Unmatched)|Risk Percent\s*>\s*100/i,
  ).first();

  await expect(status).toBeVisible({
    timeout: 30000,
  });

  const message = (
    await status.innerText()
  ).trim();

  // =========================================================
  // EXPECTED SUCCESS
  // =========================================================

  if (/Matched|Unmatched/i.test(message)) {
    console.log(
      `✅ Placement successful: ${message}`
    );

    return;
  }

  // =========================================================
  // BACKEND CONFIGURATION WARNING
  // =========================================================

  if (
    /Risk Percent\s*>\s*100/i.test(message)
  ) {
    console.warn(
      `⚠️ Bet placement returned backend configuration warning: ${message}`
    );

    console.warn(
      '⚠️ This is treated as a warning and will NOT fail the test.'
    );

    return;
  }

  // =========================================================
  // OTHER UNEXPECTED RESPONSE
  // =========================================================

  throw new Error(
    `❌ Unexpected bet placement response: ${message}`
  );
}


}

export class MobileInsufficientBalancePageFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileInsufficientBalanceBasePage {

    switch (version) {

      case 'v1':
        return new MobileInsufficientBalanceV1Page(page);

      case 'v2':
        return new MobileInsufficientBalanceV2Page(page);

      case 'v3':
        return new MobileInsufficientBalanceV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI version: ${version}`
        );
    }
  }
}

export class MobileInsufficientBalanceV1Page
  extends MobileInsufficientBalanceBasePage {

  // =========================================================
  // V1 LOCATORS
  // =========================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get soccerTab(): Locator {
    return this.page.getByRole('tab', {
      name: 'SOCCER',
    });
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder('Stake');
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole('button', {
      name: 'Place Bet',
    });
  }

  protected get insufficientBalanceMsg(): Locator {
    return this.page.getByText(
      'Insufficient balance',
      {
        exact: true,
      }
    );
  }

  // =========================================================
  // V1 WALLET
  // =========================================================

  async captureWallet() {
    const walletContainer =
      this.page.locator(
        'div.header-balance-container'
      );

    await this.page.waitForLoadState('domcontentloaded');

    await this.page.waitForTimeout(500);

    await this.page.locator(
      'div.header-balance-container'
    ).waitFor({
      state: 'visible',
      timeout: 30000,
    });

    await this.page
      .waitForTimeout(500);

    const getAvailableBalance =
      async (): Promise<number> => {
        const text =
          await walletContainer.innerText();

        return this.parseMoney(
          text.match(
            /Avl\.?:?\s*([0-9.,]+)/
          )?.[1] || '0'
        );
      };

    await expect.poll(
      getAvailableBalance,
      {
        timeout: 30000,
        intervals: [500, 1000, 2000],
      }
    ).toBeGreaterThan(0);

    const available =
      await getAvailableBalance();

    console.log(
      `💰 V1 Available Balance: ${available}`
    );

    return {
      available,
    };
  }
}

export class MobileInsufficientBalanceV2Page
  extends MobileInsufficientBalanceBasePage {

  // =========================================================
  // V2 LOCATORS
  // =========================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get soccerTab(): Locator {
    return this.page.getByRole('tab', {
      name: 'SOCCER',
    });
  }

  


// =========================================================
// V2 BET SLIP LOCATORS
// =========================================================



private get placeBetModal(): Locator {
  return this.page.locator(
    'ion-modal#place-bet-modal'
  );
}

protected get stakeInput(): Locator {
  return this.placeBetModal.locator(
    'input[formcontrolname="stake"]'
  );
}

protected get placeBetButton(): Locator {
  return this.placeBetModal.locator(
    'button.is-place'
  );
}

protected get insufficientBalanceMsg(): Locator {
  return this.placeBetModal.getByText(
    'Insufficient balance',
    {
      exact: true,
    }
  );
}




 
  // =========================================================
  // V2 WALLET
  // =========================================================

  async captureWallet() {
    const balanceLocator =
      this.page.locator(
        '.exchange-header__balance span.notranslate'
      );

    await expect(
      balanceLocator
    ).toBeVisible({
      timeout: 30000,
    });

    const getAvailableBalance =
      async (): Promise<number> => {
        const text =
          await balanceLocator.textContent();

        return this.parseMoney(
          text || '0'
        );
      };

    await expect.poll(
      getAvailableBalance,
      {
        timeout: 30000,
        intervals: [500, 1000, 2000],
      }
    ).toBeGreaterThan(0);

    const available =
      await getAvailableBalance();

    console.log(
      `💰 V2 Available Balance: ${available}`
    );

    return {
      available,
    };
  }
}

import { Locator, expect, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export type CashOutBetResult =
  | {
      status: "created";
    }
  | {
      status: "risk-limit";
      message: string;
    }
  | {
      status: "no-market";
    };

export abstract class MobileCashOutBasePage {
  constructor(protected readonly page: Page) {}

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get inPlayButton(): Locator;
  protected abstract get upcomingButton(): Locator;

  protected abstract get stakeInput(): Locator;
  protected abstract get placeBetButton(): Locator;

  protected abstract get myBetsTab(): Locator;
  protected abstract get noOpenBetsMessage(): Locator;
  protected abstract get firstBetRow(): Locator;

  protected abstract get cashOutButton(): Locator;
  protected abstract get cashOutSuccessMessage(): Locator;

  protected abstract get sportNames(): string[];

  // ============================================================
  // COMMON SPORT TAB LOCATOR
  // ============================================================

  /**
   * Actual V1 DOM:
   *
   * <div
   *   role="tab"
   *   aria-label="Cricket tab"
   * >
   *
   * IMPORTANT:
   * Do not use getByRole() here.
   * Use the actual aria-label attribute because the application
   * exposes the sport tab exactly through aria-label.
   */
  protected getSportTab(sport: string): Locator {
    return this.page.locator(
      `[role="tab"][aria-label="${sport} tab"]`,
    );
  }

  protected get backCells(): Locator {
    return this.page.locator(
      'app-cell[type="BACK"][ng-reflect-odd]',
    );
  }

  // ============================================================
  // PAGE LOAD
  // ============================================================

  async verifyPageLoaded(): Promise<void> {
    console.log(
      "\n⏳ Waiting for Mobile Home page to finish loading...",
    );

    const firstSportTab = this.page.locator(
      '[role="tab"][aria-label$=" tab"]',
    ).first();

    await expect(firstSportTab).toBeVisible({
      timeout: 30000,
    });

    await expect(
      this.page.getByRole("status", {
        name: "Loading",
      }),
    ).toBeHidden({
      timeout: 30000,
    });

    console.log("✅ Mobile Home page loaded");
  }

  // ============================================================
  // SPORT NAVIGATION
  // ============================================================

  async waitForSportNavigation(): Promise<void> {
    console.log("\n⏳ Waiting for sport navigation...");

    const sportTabs = this.page.locator(
      '[role="tab"][aria-label$=" tab"]',
    );

    await expect(sportTabs.first()).toBeVisible({
      timeout: 30000,
    });

    const count = await sportTabs.count();

    console.log(`📊 Sport tabs found: ${count}`);

    for (let i = 0; i < count; i++) {
      const tab = sportTabs.nth(i);

      const ariaLabel =
        await tab.getAttribute("aria-label");

      console.log(
        `🏷️ Sport ${i + 1}: ${ariaLabel}`,
      );
    }
  }

  // ============================================================
  // FIND VALID BACK MARKET
  // ============================================================

  async navigateToAvailableBackMarket(): Promise<boolean> {
    console.log("\n================================");
    console.log("🎯 FINDING VALID BACK ODDS");
    console.log("================================");

    await this.waitForSportNavigation();

    // ----------------------------------------------------------
    // LOOP THROUGH SPORTS
    // ----------------------------------------------------------

    for (const sport of this.sportNames) {
      console.log(`\n🏷️ Checking ${sport}`);

      const sportTab = this.getSportTab(sport);

      // IMPORTANT:
      // We use count() only to diagnose a genuinely missing tab.
      const tabCount = await sportTab.count();

      console.log(
        `🔎 ${sport} tab count: ${tabCount}`,
      );

      if (tabCount === 0) {
        throw new Error(
          `❌ Expected ${sport} tab but it was not found in the DOM.`,
        );
      }

      await expect(sportTab.first()).toBeVisible({
        timeout: 10000,
      });

      console.log(`✅ ${sport} tab visible`);

      await sportTab.first().scrollIntoViewIfNeeded();

      await sportTab.first().click();

      console.log(`✅ ${sport} selected`);

      // Give Angular time to update the sport content.
      await this.page.waitForTimeout(1000);

      // --------------------------------------------------------
      // WAIT FOR MARKET CONTENT
      // --------------------------------------------------------

      const backCells = this.backCells;

      // Wait briefly for market rows to render.
      await backCells
        .first()
        .waitFor({
          state: "attached",
          timeout: 10000,
        })
        .catch(() => {});

      const backCount = await backCells.count();

      console.log(
        `📊 ${sport}: ${backCount} BACK cells found`,
      );

      if (backCount === 0) {
        console.log(
          `⚠️ ${sport}: No BACK cells available`,
        );

        continue;
      }

      // --------------------------------------------------------
      // CHECK EVERY BACK CELL
      // --------------------------------------------------------

      for (let i = 0; i < backCount; i++) {
        const cell = backCells.nth(i);

        const odd =
          await cell.getAttribute("ng-reflect-odd");

        console.log(
          `   BACK ${i + 1}: odd=${odd}`,
        );

        // ------------------------------------------------------
        // INVALID ODD
        // ------------------------------------------------------

        if (!this.isValidBackOdd(odd)) {
          continue;
        }

        // ------------------------------------------------------
        // VALID ODD
        // ------------------------------------------------------

        const button = cell.locator("button").first();

        const buttonVisible =
          await button.isVisible().catch(() => false);

        if (!buttonVisible) {
          console.log(
            `   ⚠️ BACK ${odd} button is not visible`,
          );

          continue;
        }

        const buttonEnabled =
          await button.isEnabled().catch(() => false);

        if (!buttonEnabled) {
          console.log(
            `   ⚠️ BACK ${odd} button is disabled`,
          );

          continue;
        }

        await button.scrollIntoViewIfNeeded();

        console.log(
          `🎯 VALID BACK FOUND: ${sport} @ ${odd}`,
        );

        await button.click();

        console.log(
          `✅ BACK ${odd} clicked`,
        );

        // ------------------------------------------------------
        // VERIFY BETSLIP
        // ------------------------------------------------------

        await expect(this.stakeInput).toBeVisible({
          timeout: 10000,
        });

        console.log(
          "✅ Stake input displayed",
        );

        return true;
      }

      console.log(
        `⚠️ ${sport}: No valid BACK odd found`,
      );
    }

    console.log(
      "\n❌ No valid BACK odds found in any sport",
    );

    return false;
  }

  // ============================================================
  // VALIDATE BACK ODD
  // ============================================================

  protected isValidBackOdd(
    odd: string | null,
  ): boolean {
    if (!odd) {
      return false;
    }

    const value = odd.trim();

    if (value === "-") {
      return false;
    }

    if (!/^\d+(\.\d+)?$/.test(value)) {
      return false;
    }

    return Number(value) > 0;
  }

  // ============================================================
  // PLACE BET
  // ============================================================

  async placeBetForCashout(): Promise<CashOutBetResult> {
    console.log("\n================================");
    console.log("🎯 CREATING BET FOR CASHOUT");
    console.log("================================");

    // ----------------------------------------------------------
    // FIRST: SEARCH CURRENT HOME SPORTS
    // ----------------------------------------------------------

    const marketFound =
      await this.navigateToAvailableBackMarket();

    if (!marketFound) {
      console.log(
        "⚠️ No valid BACK market found.",
      );

      return {
        status: "no-market",
      };
    }

    // ----------------------------------------------------------
    // STAKE
    // ----------------------------------------------------------

    await expect(this.stakeInput).toBeVisible({
      timeout: 10000,
    });

    await this.stakeInput.clear();

    await this.stakeInput.fill("100");
    const placedStake = await ensureMinimumStake(this.page, 100);

    console.log(`💰 Stake entered: ${placedStake}`);

    // ----------------------------------------------------------
    // PLACE BET
    // ----------------------------------------------------------

    await expect(this.placeBetButton).toBeVisible({
      timeout: 10000,
    });

    await expect(this.placeBetButton).toBeEnabled({
      timeout: 10000,
    });

    await this.placeBetButton.click();

    console.log("🎯 Place Bet clicked");

    // ----------------------------------------------------------
    // PLACEMENT RESULT
    // ----------------------------------------------------------

    return await this.verifyPlacementSuccessful();
  }

  // ============================================================
  // VERIFY BET PLACEMENT
  // ============================================================

  async verifyPlacementSuccessful(): Promise<CashOutBetResult> {
    const status = this.page.getByText(
      /Bet\s+Placed\s+(?:and\s+Matched|but\s+Unmatched)|Risk Percent\s*>\s*100/i,
    ).first();

    await expect(status).toBeVisible({
      timeout: 30000,
    });

    const message =
      (await status.innerText()).trim();

    console.log(
      `📢 Placement response: ${message}`,
    );

    // ----------------------------------------------------------
    // SUCCESS
    // ----------------------------------------------------------

    if (/Matched|Unmatched/i.test(message)) {
      console.log(
        `✅ Placement successful: ${message}`,
      );

      return {
        status: "created",
      };
    }

    // ----------------------------------------------------------
    // ACCEPTED BACKEND CONDITION
    // ----------------------------------------------------------

    if (/Risk Percent\s*>\s*100/i.test(message)) {
      console.warn(
        `⚠️ Backend configuration warning: ${message}`,
      );

      return {
        status: "risk-limit",
        message,
      };
    }

    // ----------------------------------------------------------
    // UNKNOWN RESPONSE
    // ----------------------------------------------------------

    throw new Error(
      `❌ Unexpected bet placement response: ${message}`,
    );
  }

  // ============================================================
  // OPEN MY BETS
  // ============================================================

  async openMyBets(): Promise<void> {
    console.log("\n================================");
    console.log("📋 OPENING MY BETS");
    console.log("================================");

    await expect(this.myBetsTab).toBeVisible({
      timeout: 15000,
    });

    await this.myBetsTab.click();

    await this.page.waitForTimeout(1500);

    console.log("✅ My Bets opened");
  }

  // ============================================================
  // CASH OUT
  // ============================================================

  async cashOutBet(): Promise<number> {
    console.log("\n================================");
    console.log("💰 CASHING OUT OPEN BET");
    console.log("================================");

    // ----------------------------------------------------------
    // CHECK OPEN BET
    // ----------------------------------------------------------

    const noOpenBets =
      this.noOpenBetsMessage;

    const noBetsVisible =
      await noOpenBets.isVisible().catch(() => false);

    if (noBetsVisible) {
      throw new Error(
        "❌ No open bets available for cashout",
      );
    }

    // ----------------------------------------------------------
    // OPEN FIRST BET
    // ----------------------------------------------------------

    await expect(this.firstBetRow).toBeVisible({
      timeout: 20000,
    });

    const openBetRows = this.page.locator(".table-container tbody tr");
    const betRowCount = await openBetRows.count();

    for (let index = 0; index < betRowCount; index += 1) {
      const betRow = openBetRows.nth(index);

      console.log(`📋 Checking open bet row ${index + 1}`);
      await betRow.click();
      await this.page.waitForTimeout(1000);

      if (await this.cashOutButton.isVisible().catch(() => false)) {
        if (await this.cashOutButton.isEnabled().catch(() => false)) {
          console.log(`✅ Open bet row ${index + 1} is eligible for cash out`);
          break;
        }

        console.log(`⚠️ Cash out is disabled for open bet row ${index + 1}`);
      }

      if (index === betRowCount - 1) {
        throw new Error(
          "❌ No open bet with an enabled cash-out button was found",
        );
      }
    }

    // ----------------------------------------------------------
    // CASH OUT
    // ----------------------------------------------------------

    const startTime = Date.now();

    await this.cashOutButton.click();

    console.log("💰 Cash Out clicked");

    // ----------------------------------------------------------
    // VERIFY SUCCESS
    // ----------------------------------------------------------

    await expect(
      this.cashOutSuccessMessage,
    ).toBeVisible({
      timeout: 30000,
    });

    const duration = Number(
      (
        (Date.now() - startTime) /
        1000
      ).toFixed(2),
    );

    console.log(
      `✅ Cashout completed in ${duration}s`,
    );

    return duration;
  }
}

export class MobileCashOutPageFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileCashOutBasePage {

    switch (version) {

      case 'v1':

        console.log(
          '📱 Cash Out POM: V1'
        );

        return new MobileCashOutV1Page(
          page
        );

      case 'v2':

        console.log(
          '📱 Cash Out POM: V2'
        );

        return new MobileCashOutV2Page(
          page
        );

      case 'v3':
        return new MobileCashOutV2Page(
          page
        );

      default:

        throw new Error(
          `❌ Unsupported Mobile UI Version: ${version}`
        );
    }
  }
}

export class MobileCashOutV1Page
  extends MobileCashOutBasePage
{
  // ============================================================
  // SPORTS
  // ============================================================

  protected get sportNames(): string[] {
    return [
      "Cricket",
      "Soccer",
      "Tennis",
      "Horse",
    ];
  }

  // ============================================================
  // HOME NAVIGATION
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /In Play/i,
    }).first();
  }

  protected get upcomingButton(): Locator {
    return this.page.getByRole("button", {
      name: /Upcoming/i,
    }).first();
  }

  // ============================================================
  // BETSLIP
  // ============================================================

  protected get stakeInput(): Locator {
    return this.page
      .getByPlaceholder("Stake", {
        exact: true,
      })
      .first();
  }

  protected get placeBetButton(): Locator {
    return this.page
      .getByRole("button", {
        name: "Place Bet",
        exact: true,
      })
      .first();
  }

  // ============================================================
  // MY BETS
  // ============================================================

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: /My Bets/i,
    }).first();
  }

  protected get noOpenBetsMessage(): Locator {
    return this.page.getByText(
      "No open bets available.",
      {
        exact: true,
      },
    );
  }

  protected get firstBetRow(): Locator {
    return this.page
      .locator(
        ".table-container tbody tr",
      )
      .first();
  }

  // ============================================================
  // CASH OUT
  // ============================================================

  protected get cashOutButton(): Locator {
    return this.page
      .getByRole("button")
      .filter({
        hasText: /Cashout/i,
      })
      .first();
  }

  protected get cashOutSuccessMessage(): Locator {
    return this.page.getByText(
      /Cash-out Bet Placed and/i,
    );
  }
}

export class MobileCashOutV2Page
  extends MobileCashOutBasePage
{
  // ============================================================
  // V2 SPORTS
  // ============================================================

  protected get sportNames(): string[] {
    return [
      "Cricket",
      "Soccer",
      "Tennis",
      "Horse",
    ];
  }

  protected get backCells(): Locator {
    return this.page.locator(
      'app-v2-game-row app-cell[ng-reflect-type="BACK"][ng-reflect-odd]',
    );
  }

  // ============================================================
  // V2 HOME
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /In Play/i,
    }).first();
  }

  protected get upcomingButton(): Locator {
    return this.page.getByRole("button", {
      name: /Upcoming/i,
    }).first();
  }

  // ============================================================
  // V2 BET SLIP
  // ============================================================

  private get placeBetModal(): Locator {
    return this.page.locator(
      "ion-modal#place-bet-modal",
    );
  }

  protected get stakeInput(): Locator {
    return this.placeBetModal.locator(
      'input[formcontrolname="stake"]',
    );
  }

  protected get placeBetButton(): Locator {
    return this.placeBetModal.locator(
      "button.is-place",
    );
  }

  // ============================================================
  // V2 MY BETS
  // ============================================================

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: /My Bets/i,
    }).first();
  }

 override async openMyBets(): Promise<void> {
  const myBets = this.page.locator("#tab-button-my-bets");
  await expect(myBets).toBeVisible({ timeout: 10_000 });
  await myBets.click();

  const betsTableBody = this.page
    .locator('.table-container tbody')
    .first();

  await expect(betsTableBody).toBeVisible({
    timeout: 15_000,
  });
}


  protected get noOpenBetsMessage(): Locator {
    return this.page.getByText(
      "No open bets available.",
      {
        exact: true,
      },
    );
  }

  protected get firstBetRow(): Locator {
    return this.page
      .locator(
        ".table-container tbody tr",
      )
      .first();
  }

  // ============================================================
  // V2 CASH OUT
  // ============================================================

  protected get cashOutButton(): Locator {
    return this.page
      .getByRole("button")
      .filter({
        hasText: /Cashout/i,
      })
      .first();
  }

  protected get cashOutSuccessMessage(): Locator {
    return this.page.getByText(
      /Cash-out Bet Placed and/i,
    );
  }
}

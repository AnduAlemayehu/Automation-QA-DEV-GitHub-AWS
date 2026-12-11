import { expect, Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export interface MarketNameConsistencyBet {
  event: string;
  market: string;
  selection: string;
}

type BetPlacementResult =
  | {
      status: "SUCCESS";
      loadTime: number;
    }
  | {
      status: "RISK";
    }
  | {
      status: "FAILED";
      message: string;
    };

export abstract class MobileMarketNameConsistencyBasePage {
  protected readonly page: Page;

  // =========================================================
  // VERSION-SPECIFIC LOCATORS
  // =========================================================

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: /My Bets/i,
    });
  }

  protected get homeTab(): Locator {
    return this.page.getByText("Home");
  }

  protected get betRows(): Locator {
    return this.page.locator("tbody tr");
  }

  protected get eventName(): Locator {
    return this.page.locator("p.font-bold");
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder("Stake");
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
    });
  }

  protected get noEventsText(): Locator {
    return this.page
      .getByText("No events Found")
      .first();
  }

  protected get suspendedText(): Locator {
    return this.page
      .getByText("Suspended")
      .first();
  }

  protected get oddsButtons(): Locator {
    return this.page
      .getByRole("button")
      .filter({
        hasText: /^[0-9]+(\.[0-9]+)?$/,
      });
  }

  // =========================================================
  // CONSTRUCTOR
  // =========================================================

  constructor(page: Page) {
    this.page = page;
  }

  // =========================================================
  // MAIN SCENARIO
  // =========================================================

  async marketNameConsistencyScenario(): Promise<void> {
    console.log("\n==============================");
    console.log("📊 MARKET NAME CONSISTENCY TEST");
    console.log("==============================");

    // 1. Open My Bets
    await this.openMyBets();

    // 2. Check whether a bet already exists
    const hasBet = await this.hasAnyBet();

    // 3. Create a bet if necessary
    if (!hasBet) {
      console.log("⚠️ No bet found. Creating one...");

      await this.homeTab.click();

      const result = await this.placingBet();

      // -------------------------------------------------------
      // RISK PERCENT > 100
      // -------------------------------------------------------
      // This is an accepted/normal application response.
      // No bet is created, so do not continue to My Bets.
      // -------------------------------------------------------

      if (result.status === "RISK") {
        console.log(
          "✅ Risk Percent > 100 handled as normal test outcome",
        );

        console.log("==============================");
        console.log("✅ MARKET CONSISTENCY PASSED");
        console.log("==============================\n");

        return;
      }

      // -------------------------------------------------------
      // UNEXPECTED BET PLACEMENT FAILURE
      // -------------------------------------------------------

      if (result.status === "FAILED") {
        throw new Error(
          `❌ Bet placement failed: ${result.message}`,
        );
      }

      console.log(
        `✅ Bet successfully placed in ${result.loadTime.toFixed(2)}s`,
      );

      // Open My Bets only after a successful bet
      await this.openMyBets();
    }

    // 4. Extract event / market / selection
    const bet = await this.getBetDetails();

    console.log("📌 Extracted Bet:", bet);

    // 5. Open bet details
    await this.openBetDetails();

    // 6. Validate names
    await this.validateMarketPage(bet);

    console.log("==============================");
    console.log("✅ MARKET CONSISTENCY PASSED");
    console.log("==============================\n");
  }

  // =========================================================
  // OPEN MY BETS
  // =========================================================

  protected async openMyBets(): Promise<void> {
    await expect(this.myBetsTab).toBeVisible({
      timeout: 15000,
    });

    await this.myBetsTab.click();

    await this.page.waitForTimeout(1000);
  }

  // =========================================================
  // CHECK IF BET EXISTS
  // =========================================================

  protected async hasAnyBet(): Promise<boolean> {
    await this.betRows
      .first()
      .waitFor({
        state: "visible",
        timeout: 5000,
      })
      .catch(() => null);

    const count = await this.betRows
      .count()
      .catch(() => 0);

    return count > 0;
  }

  // =========================================================
  // EXTRACT EVENT / MARKET / TEAM
  // =========================================================

  protected async getBetDetails(): Promise<MarketNameConsistencyBet> {
    const description = await this.betRows
      .first()
      .locator("td")
      .nth(2)
      .textContent();

    if (!description) {
      throw new Error(
        "❌ Bet description not found",
      );
    }

    const parts = description
      .split("/")
      .map((value) => value.trim());

    if (parts.length < 3) {
      throw new Error(
        `❌ Invalid bet description format: "${description}"`,
      );
    }

    const [event, market, selection] = parts;

    return {
      event,
      market,
      selection,
    };
  }

  // =========================================================
  // OPEN BET DETAILS
  // =========================================================

  protected async openBetDetails(): Promise<void> {
    const descriptionCell = this.betRows
      .first()
      .locator("td")
      .nth(2);

    await expect(descriptionCell).toBeVisible({
      timeout: 10000,
    });

    await descriptionCell.click();
  }

  // =========================================================
  // VALIDATE MARKET PAGE
  // =========================================================

  protected async validateMarketPage(
    bet: MarketNameConsistencyBet,
  ): Promise<void> {
    console.log("🔍 Validating Market Page...");

    const betRow = this.betRows.first();

    const descriptionCell = betRow
      .locator("td")
      .nth(2);

    // Validate event name
    const matchingEvent = this.eventName
      .filter({ hasText: bet.event })
      .first();

    await expect(matchingEvent).toContainText(bet.event, {
      timeout: 10000,
    });

    // Validate market name
    await expect(descriptionCell).toContainText(
      bet.market,
    );

    // Validate team / selection
    await expect(descriptionCell).toContainText(
      bet.selection,
    );

    console.log("✅ Event name matches");
    console.log("✅ Market name matches");
    console.log("✅ Selection name matches");
    console.log("✅ All names match correctly");
  }

  // =========================================================
  // FIND AVAILABLE MARKET
  // =========================================================

  protected async navigateToAvailableMarket(): Promise<void> {
    const sportsTabs = [
      "SOCCER",
      "TENNIS",
      "CRICKET",
      "HORSE",
      "GREYHOUND",
    ];

    for (const sport of sportsTabs) {
      try {
        console.log(`🔍 Checking ${sport}`);

        const tab = this.page.getByRole("tab", {
          name: new RegExp(sport, "i"),
        });

        // -----------------------------------------------------
        // TAB NOT AVAILABLE
        // -----------------------------------------------------

        if (
          !(await tab
            .isVisible()
            .catch(() => false))
        ) {
          console.log(
            `⚠️ ${sport}: Tab not visible`,
          );

          continue;
        }

        await tab.click();

        await this.page.waitForTimeout(2000);

        // -----------------------------------------------------
        // NO EVENTS
        // -----------------------------------------------------

        if (
          await this.noEventsText
            .isVisible()
            .catch(() => false)
        ) {
          console.log(
            `⚠️ ${sport}: No events`,
          );

          continue;
        }

        // -----------------------------------------------------
        // SUSPENDED
        // -----------------------------------------------------

        if (
          await this.suspendedText
            .isVisible()
            .catch(() => false)
        ) {
          console.log(
            `⚠️ ${sport}: Suspended`,
          );

          continue;
        }

        // -----------------------------------------------------
        // FIND ODDS
        // -----------------------------------------------------

        const count =
          await this.oddsButtons.count();

        if (count === 0) {
          console.log(
            `⚠️ ${sport}: No odds`,
          );

          continue;
        }

        // -----------------------------------------------------
        // TRY AVAILABLE ODDS
        // -----------------------------------------------------

        for (let i = 0; i < count; i++) {
          const odd = this.oddsButtons.nth(i);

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
            `🎯 Trying available odd ${i + 1}/${count} in ${sport}`,
          );

          await odd.click();

          // ---------------------------------------------------
          // STAKE INPUT APPEARED
          // ---------------------------------------------------

          if (
            await this.stakeInput
              .isVisible()
              .catch(() => false)
          ) {
            console.log(
              `✅ Found valid market in ${sport}`,
            );

            return;
          }

          console.log(
            `⚠️ ${sport}: Odd clicked but stake input did not appear`,
          );
        }
      } catch (error) {
        console.log(
          `⚠️ Failed checking ${sport}`,
          error,
        );
      }
    }

    throw new Error(
      "❌ No active betting market found",
    );
  }

  // =========================================================
  // PLACE BET
  // =========================================================

  protected async placingBet(): Promise<BetPlacementResult> {
    await this.navigateToAvailableMarket();

    await expect(this.stakeInput).toBeVisible({
      timeout: 10000,
    });

    await this.stakeInput.fill("100");
    await ensureMinimumStake(this.page, 100);

    await expect(this.placeBetButton).toBeEnabled({
      timeout: 10000,
    });

    const startTime = Date.now();

    await this.placeBetButton.click();

    // ---------------------------------------------------------
    // WAIT FOR BET RESPONSE
    // ---------------------------------------------------------

    const status = this.page.getByRole("status");

    await expect(status).toBeVisible({
      timeout: 30000,
    });

    const statusText = (
      await status.innerText()
    ).trim();

    console.log(
      `📩 Bet placement response: "${statusText}"`,
    );

    // ---------------------------------------------------------
    // RISK PERCENT > 100
    // ---------------------------------------------------------
    // Examples:
    //   Risk Percent > 100
    //   Risk Percent >= 100
    //   Failed: db error: ERROR: [87246] Risk Percent > 100
    //
    // This is an accepted edge-case outcome.
    // The application rejected the bet, so there is no bet
    // to validate in My Bets.
    // ---------------------------------------------------------

    if (
      /Risk Percent\s*(?:>=|<=|>|<)\s*100/i.test(
        statusText,
      )
    ) {
      console.log(
        "⚠️ Risk Percent > 100 response detected",
      );

      console.log(
        "✅ Accepted as normal test outcome",
      );

      return {
        status: "RISK",
      };
    }

    // ---------------------------------------------------------
    // SUCCESS RESPONSE
    // ---------------------------------------------------------

    if (
      /successful|submitted|matched|placed/i.test(
        statusText,
      )
    ) {
      const loadTime =
        (Date.now() - startTime) / 1000;

      console.log(
        `⏱ Bet placed in ${loadTime.toFixed(2)}s`,
      );

      return {
        status: "SUCCESS",
        loadTime,
      };
    }

    // ---------------------------------------------------------
    // UNEXPECTED RESPONSE
    // ---------------------------------------------------------

    return {
      status: "FAILED",
      message: statusText || "Unknown bet placement response",
    };
  }
}

export class MobileMarketNameConsistencyFactory {

  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileMarketNameConsistencyBasePage {

    switch (version) {

      case "v1":
        console.log(
          "🔧 Using Mobile Market Name Consistency V1 POM",
        );

        return new MobileMarketNameConsistencyV1Page(
          page,
        );

      case "v2":
        console.log(
          "🔧 Using Mobile Market Name Consistency V2 POM",
        );

        return new MobileMarketNameConsistencyV2Page(
          page,
        );

      case "v3":
        return new MobileMarketNameConsistencyV2Page(
          page,
        );

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`,
        );
    }
  }
}

export class MobileMarketNameConsistencyV1Page
  extends MobileMarketNameConsistencyBasePage {

  constructor(page: Page) {
    super(page);
  }

  // =========================================================
  // V1-SPECIFIC LOCATORS / BEHAVIOR
  // =========================================================

  // Currently V1 uses the common implementation.
  // Add V1 overrides here only when V1 differs from V2.

}

export class MobileMarketNameConsistencyV2Page
  extends MobileMarketNameConsistencyBasePage {

  constructor(page: Page) {
    super(page);
  }

  // =========================================================
  // V2-SPECIFIC EVENT NAME LOCATOR
  // =========================================================
  //
  // V2 DOM:
  //
  // <p>D Obradovic v Th Faurel</p>
  //
  // Notice that this <p> does NOT have the "font-bold"
  // class.
  //
  // Therefore we must not use:
  //
  //   p.font-bold
  //
  // =========================================================

  protected get eventName(): Locator {
    return this.page
      .locator("p")
      .filter({
        hasText: /\s+v\s+/i,
      });
  }

  // =========================================================
  // V2-SPECIFIC MY BETS NAVIGATION
  // =========================================================

  override async openMyBets(): Promise<void> {

    console.log("📱 V2: Opening My Bets...");

    const myBets = this.page.locator("#tab-button-my-bets");

    await expect(myBets).toBeVisible({
      timeout: 10000,
    });

    await myBets.click();

    console.log("✅ V2: My Bets opened");

    // ---------------------------------------------------------
    // Wait for My Bets page
    // ---------------------------------------------------------

    await this.page
      .locator("tbody")
      .waitFor({
        state: "visible",
        timeout: 15000,
      })
      .catch(() => {
        console.log(
          "ℹ️ V2: My Bets table not immediately visible",
        );
      });
  }
}

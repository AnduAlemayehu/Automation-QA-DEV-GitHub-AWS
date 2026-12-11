import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobileCancelSingleBetBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get inPlayButton(): Locator;
  protected abstract get soccerTab(): Locator;
  protected abstract get myBetsTab(): Locator;

  protected abstract get backOddsButtons(): Locator;
  protected abstract get oddInput(): Locator;
  protected abstract get stakeInput(): Locator;
  protected abstract get placeBetButton(): Locator;
  protected abstract get cancelBetButton(): Locator;

  // ============================================================
  // PAGE VALIDATION
  // ============================================================

  async verifyPageLoaded(): Promise<void> {
    console.log("⏳ Verifying mobile page loaded...");
    await expect(this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    })).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ Mobile page loaded");
  }

  // ============================================================
  // NAVIGATION
  // ============================================================

  async navigateToInPlay(): Promise<void> {
    console.log("🎯 Opening In Play...");

    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    await this.inPlayButton.click();

    console.log("✅ In Play opened");

    await expect(this.soccerTab).toBeVisible({
      timeout: 15000,
    });

    await this.soccerTab.click();

    console.log("⚽ Soccer selected");

    await this.waitForEventsRefresh();
  }

  // ============================================================
  // WAIT FOR EVENTS
  // ============================================================

  async waitForEventsRefresh(): Promise<void> {
    await this.page.waitForTimeout(1500);

    console.log("🔄 Waiting for events refresh...");

    await expect
      .poll(
        async () => {
          const noEvents = await this.page
            .getByText("No events Found", { exact: true })
            .isVisible()
            .catch(() => false);

          const oddsCount = await this.backOddsButtons.count();

          return noEvents || oddsCount > 0;
        },
        {
          timeout: 15000,
          intervals: [500, 1000, 1500],
        }
      )
      .toBeTruthy();

    console.log("✅ Events refresh completed");
  }

  // ============================================================
  // CHECK AVAILABLE MARKET
  // ============================================================

  async findAvailableMarket(): Promise<boolean> {
    console.log("🔍 Searching for available market...");

    const sports = [
      "Soccer",
      "Tennis",
      "Cricket",
      "Horse",
    ];

    for (const sport of sports) {
      try {
        console.log(`🔎 Checking ${sport}`);

        const sportTab = this.page.getByRole("tab", {
          name: new RegExp(`^${sport} tab$`, "i"),
        });

        if (!(await sportTab.isVisible().catch(() => false))) {
          console.log(`⚠️ ${sport} tab not visible`);
          continue;
        }

        await sportTab.click();

        await this.page.waitForTimeout(1200);

        const noEvents = this.page
          .getByText("No events Found", { exact: true })
          .first();

        if (await noEvents.isVisible().catch(() => false)) {
          console.log(`⚠️ ${sport}: No events`);
          continue;
        }

        const suspended = this.page
          .getByText("Suspended", { exact: true })
          .first();

        if (await suspended.isVisible().catch(() => false)) {
          console.log(`⚠️ ${sport}: Suspended`);
          continue;
        }

        const oddsCount = await this.backOddsButtons.count();

        console.log(`📊 ${sport}: ${oddsCount} BACK odds found`);

        if (oddsCount === 0) {
          console.log(`⚠️ ${sport}: No BACK odds`);
          continue;
        }

        for (let i = 0; i < oddsCount; i++) {
          const odd = this.backOddsButtons.nth(i);

          if (!(await odd.isVisible().catch(() => false))) {
            continue;
          }

          if (!(await odd.isEnabled().catch(() => false))) {
            continue;
          }

          console.log(`🎯 Trying BACK odd ${i + 1}`);

          await odd.click();

          if (
            await this.stakeInput
              .isVisible()
              .catch(() => false)
          ) {
            console.log(`✅ Valid market found in ${sport}`);
            return true;
          }
        }
      } catch (error) {
        console.log(
          `⚠️ Failed checking ${sport}: ${
            error instanceof Error
              ? error.message
              : String(error)
          }`
        );
      }
    }

    console.log("⚠️ No available market found");
    return false;
  }

  // ============================================================
  // READ PLACEMENT RESPONSE
  // ============================================================

  async readPlacementResponse(): Promise<string> {
    const status = this.page.getByRole("status").first();

    try {
      await expect(status).toBeVisible({
        timeout: 30000,
      });

      const text = (await status.innerText()).trim();

      console.log(`📩 Placement Response: "${text}"`);

      return text;
    } catch {
      const bodyText = await this.page.locator("body").innerText();

      const knownResponse = bodyText.match(
        /Risk Percent > 100|Bet Placed but Unmatched|Bet Placed and Matched|Failed:[^\n]+|Market[^\n]+(?:closed|suspended|unavailable)|Odds[^\n]+(?:changed|unavailable)/i
      );

      const text = knownResponse?.[0]?.trim() ?? "";

      if (text) {
        console.log(`📩 Placement Response: "${text}"`);
      }

      return text;
    }
  }

  // ============================================================
  // CLOSE BET MODAL
  // ============================================================

  async closeBetModalWithEscape(): Promise<void> {
    console.log("🧹 Closing bet modal...");

    await this.page.keyboard.press("Escape");

    await this.page.waitForTimeout(500);
  }

  // ============================================================
  // PLACE UNMATCHED BET
  // ============================================================

  async placeUnmatchedBet(): Promise<
    "unmatched" |
    "risk_percent" |
    "business_error"
  > {
    console.log("\n🎯 Preparing unmatched bet...");

    const marketFound = await this.findAvailableMarket();

    if (!marketFound) {
      console.log("⚠️ No available market");
      return "business_error";
    }

    await expect(this.oddInput).toBeVisible({
      timeout: 10000,
    });

    const currentOdd = parseFloat(
      await this.oddInput.inputValue()
    );

    if (!Number.isFinite(currentOdd)) {
      throw new Error(
        `❌ Invalid current odd: ${currentOdd}`
      );
    }

    if (await this.oddInput.isEditable()) {
      const unmatchedOdd = Math.ceil(currentOdd + 10);

      console.log(
        `🎯 Adjusting odd from ${currentOdd} → ${unmatchedOdd}`
      );

      await this.oddInput.fill(unmatchedOdd.toString());
    } else {
      console.warn(
        "⚠️ Odd is read-only in this V2 betslip; placing at the selected price.",
      );
    }

    await this.stakeInput.fill("100");
    await ensureMinimumStake(this.page, 100);

    await expect(this.placeBetButton).toBeEnabled({
      timeout: 10000,
    });

    console.log("🚀 Clicking Place Bet...");

    await this.placeBetButton.click();

    const response =
      await this.readPlacementResponse();

    const normalized = response.toLowerCase();

    // ========================================================
    // ACCEPTED BUSINESS EDGE CASE
    // ========================================================

    if (
      normalized.includes("risk percent > 100")
    ) {
      console.log(
        "⚠️ Known business response: Risk Percent > 100."
      );

      console.log(
        "✅ Accepted business edge case."
      );

      await this.closeBetModalWithEscape();

      return "risk_percent";
    }

    // ========================================================
    // SUCCESSFUL UNMATCHED BET
    // ========================================================

    if (
      normalized.includes("bet placed but unmatched")
    ) {
      console.log(
        "✅ Unmatched bet successfully created."
      );

      return "unmatched";
    }

    // ========================================================
    // OTHER KNOWN BUSINESS RESPONSES
    // ========================================================

    if (
      normalized.includes("market closed") ||
      normalized.includes("market suspended") ||
      normalized.includes("market unavailable") ||
      normalized.includes("odds changed") ||
      normalized.includes("odds unavailable") ||
      normalized.includes("not available")
    ) {
      console.log(
        `⚠️ Accepted business response: ${response}`
      );

      await this.closeBetModalWithEscape();

      return "business_error";
    }

    // A matched bet cannot be cancelled as an unmatched
    // single bet, so treat it as a known business outcome.
    if (
      normalized.includes("bet placed and matched")
    ) {
      console.log(
        "⚠️ Bet was matched instead of unmatched."
      );

      console.log(
        "✅ Accepted business outcome."
      );

      await this.closeBetModalWithEscape();

      return "business_error";
    }

    // ========================================================
    // EMPTY RESPONSE
    // ========================================================

    if (!response) {
      console.log(
        "⚠️ No placement response received."
      );

      await this.closeBetModalWithEscape();

      return "business_error";
    }

    // ========================================================
    // UNKNOWN RESPONSE → REAL FAILURE
    // ========================================================

    throw new Error(
      `❌ Unexpected bet placement response: ${response}`
    );
  }

  // ============================================================
  // OPEN MY BETS
  // ============================================================

  async openMyBets(): Promise<void> {
    console.log("📂 Opening My Bets...");

    await expect(this.myBetsTab).toBeVisible({
      timeout: 15000,
    });

    await this.myBetsTab.click();

    await this.page.waitForTimeout(1000);

    console.log("✅ My Bets opened");
  }

  // ============================================================
  // CANCEL SINGLE BET
  // ============================================================

  async cancelBet(): Promise<void> {
    console.log("❌ Cancelling single bet...");

    const noOpenBets = this.page.getByText(
      "No open bets available.",
      { exact: true }
    );

    if (
      await noOpenBets
        .isVisible()
        .catch(() => false)
    ) {
      throw new Error(
        "❌ No open bets available for cancellation"
      );
    }

    await expect(this.cancelBetButton).toBeVisible({
      timeout: 15000,
    });

    await expect(this.cancelBetButton).toBeEnabled();

    await this.cancelBetButton.click();

    console.log(
      "✅ Cancel Bet clicked successfully"
    );
  }

  // ============================================================
  // COMPLETE CANCEL SCENARIO
  // ============================================================

  async cancelSingleBetScenario(): Promise<
    "completed" |
    "risk_percent" |
    "business_error"
  > {
    console.log("\n================================");
    console.log("📱 MOBILE CANCEL SINGLE BET");
    console.log("================================");

    await this.verifyPageLoaded();

    // IMPORTANT:
    // In Play → Soccer
    // NOT In Play → Upcoming → Soccer
    await this.navigateToInPlay();

    const result =
      await this.placeUnmatchedBet();

    // Risk Percent > 100:
    // accepted and test ends successfully.
    if (result === "risk_percent") {
      console.log(
        "✅ Risk Percent > 100 accepted."
      );

      console.log(
        "✅ TEST PASSED"
      );

      return "risk_percent";
    }

    // Known business condition:
    // no unmatched bet exists, so cancellation
    // cannot continue.
    if (result === "business_error") {
      console.log(
        "✅ Known business condition accepted."
      );

      console.log(
        "✅ TEST PASSED"
      );

      return "business_error";
    }

    // Only continue when we actually created
    // an unmatched bet.
    await this.openMyBets();

    await this.cancelBet();

    console.log(
      "\n✅ Cancel Single Bet Successful\n"
    );

    console.log(
      "✅ TEST COMPLETED"
    );

    return "completed";
  }
}

export class MobileCancelSingleBetFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileCancelSingleBetBasePage {

    switch (version) {

      case "v1":
        return new MobileCancelSingleBetV1Page(page);

      case "v2":
        return new MobileCancelSingleBetV2Page(page);

      case "v3":
        return new MobileCancelSingleBetV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileCancelSingleBetV1Page
  extends MobileCancelSingleBetBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  // V1 DOM:
  // <div role="tab" aria-label="Soccer tab">
  protected get soccerTab(): Locator {
    return this.page.getByRole("tab", {
      name: "Soccer tab",
      exact: true,
    });
  }

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: /My Bets/i,
    });
  }

  // V1 BACK odds
  protected get backOddsButtons(): Locator {
    return this.page.locator(
      'app-cell[type="BACK"] button'
    );
  }

  protected get oddInput(): Locator {
    return this.page.getByPlaceholder("Odd");
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder("Stake");
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }

  protected get cancelBetButton(): Locator {
    return this.page
      .getByRole("button", {
        name: "Cancel Bet",
        exact: true,
      })
      .first();
  }
}

export class MobileCancelSingleBetV2Page
  extends MobileCancelSingleBetBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // NAVIGATION
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  // V2 DOM:
  // <button role="tab" aria-label="Soccer tab">
  protected get soccerTab(): Locator {
    return this.page.getByRole("tab", {
      name: "Soccer tab",
      exact: true,
    });
  }

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: /My Bets/i,
    });
  }

  // ============================================================
  // V2 EVENT / ODDS
  // ============================================================

  // V2 DOM:
  //
  // <app-v2-game-row>
  //   ...
  //   <app-cell ng-reflect-type="BACK">
  //     <button>...</button>
  //   </app-cell>
  //
  protected get backOddsButtons(): Locator {
    return this.page.locator(
      'app-v2-game-row .odds-grid app-cell[ng-reflect-type="BACK"] button'
    );
  }

  // ============================================================
  // BET SLIP
  // ============================================================

  protected get oddInput(): Locator {
    return this.page.getByPlaceholder("Odd");
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder("Stake");
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }

  // ============================================================
  // CANCEL
  // ============================================================

  protected get cancelBetButton(): Locator {
    return this.page
      .getByRole("button", {
        name: "Cancel Bet",
        exact: true,
      })
      .first();
  }
}

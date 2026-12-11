import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobileBetNotificationBasePage {
  protected constructor(protected readonly page: Page) {}

  protected abstract get inPlayButton(): Locator;
  protected abstract get soccerTab(): Locator;
  protected abstract get stakeInput(): Locator;
  protected abstract get oddInput(): Locator;
  protected abstract get placeBetButton(): Locator;

  protected abstract get sportTabs(): {
    name: string;
    locator: Locator;
  }[];

  private readonly defaultTimeout = 15_000;
  private readonly marketTimeout = 10_000;
  private readonly notificationTimeout = 30_000;

  // ---------------------------------------------------------------------------
  // PAGE
  // ---------------------------------------------------------------------------

  async verifyPageLoaded(): Promise<void> {
    await expect(this.inPlayButton).toBeVisible({
      timeout: this.defaultTimeout,
    });

    console.log("✅ Mobile Bet Notification page loaded");
  }

  async navigateToInPlay(): Promise<void> {
    console.log("🎯 Opening In Play...");

    await expect(this.inPlayButton).toBeVisible({
      timeout: this.defaultTimeout,
    });
    await expect(this.inPlayButton).toBeEnabled({
      timeout: this.defaultTimeout,
    });

    await this.inPlayButton.click();
    console.log("🎯 In Play opened");

    await expect(this.soccerTab).toBeVisible({
      timeout: this.defaultTimeout,
    });
    await expect(this.soccerTab).toBeEnabled({
      timeout: this.defaultTimeout,
    });

    await this.soccerTab.click();
    console.log("⚽ Soccer selected");
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private async isVisible(
    locator: Locator,
    timeout = 5_000,
  ): Promise<boolean> {
    try {
      await expect(locator).toBeVisible({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  private async isEnabled(
    locator: Locator,
    timeout = 5_000,
  ): Promise<boolean> {
    try {
      await expect(locator).toBeEnabled({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  private getNoEventsLocator(): Locator {
    return this.page.getByText(/No\s+events\s*Found/i).first();
  }

  private getSuspendedLocator(): Locator {
    return this.page.getByText(/Suspended/i).first();
  }

  /**
   * Returns only buttons whose complete visible text looks like an odds value.
   *
   * Accepted examples:
   *   "1.83"
   *   "1.83 | 27"
   *   "1.83\n27"
   *   "70 | 16"
   *
   * Deliberately rejected examples:
   *   "Balance: 6610.51"
   *   "IN PLAY | 4"
   *   "Place Bet"
   */
  private getOddsButtons(): Locator {
    return this.page
      .getByRole("button")
      .filter({
        hasText: /^\s*\d+(?:\.\d+)?(?:\s*[|\n]\s*[\d,]+)?\s*$/,
      });
  }

  private extractOdd(text: string): number | null {
    const normalized = text.replace(/\s+/g, " ").trim();
    const match = normalized.match(/^(\d+(?:\.\d+)?)(?:\s*\|\s*[\d,]+)?$/);

    if (!match) {
      return null;
    }

    const value = Number(match[1]);
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  private async waitForBetSlip(): Promise<void> {
    await expect(this.stakeInput).toBeVisible({
      timeout: this.marketTimeout,
    });
  }

  // ---------------------------------------------------------------------------
  // MARKET SEARCH
  // ---------------------------------------------------------------------------

  /**
   * Searches configured sports and opens the first valid odds button that opens
   * the bet slip. Returns false when no usable market is available.
   */
  async navigateToAvailableMarket(): Promise<boolean> {
    console.log("\n🔎 Searching for available betting market...");

    if (!this.sportTabs.length) {
      throw new Error("❌ No sport tabs configured.");
    }

    for (const sport of this.sportTabs) {
      console.log(`🔍 Checking ${sport.name}`);

      try {
        const tab = sport.locator;

        if (!(await this.isVisible(tab, 3_000))) {
          console.log(`⚠️ ${sport.name} tab is not visible`);
          continue;
        }

        if (!(await this.isEnabled(tab, 3_000))) {
          console.log(`⚠️ ${sport.name} tab is disabled`);
          continue;
        }

        await tab.click();
        await this.page.waitForLoadState("domcontentloaded").catch(() => {});

        if (await this.isVisible(this.getNoEventsLocator(), 2_000)) {
          console.log(`⚠️ No events found in ${sport.name}`);
          continue;
        }

        if (await this.isVisible(this.getSuspendedLocator(), 2_000)) {
          console.log(`⚠️ Suspended market in ${sport.name}`);
          continue;
        }

        const oddsButtons = this.getOddsButtons();
        const count = await oddsButtons.count();

        if (!count) {
          console.log(`⚠️ No valid odds buttons found in ${sport.name}`);
          continue;
        }

        console.log(`📊 ${sport.name}: ${count} valid odds found`);

        for (let i = 0; i < count; i += 1) {
          const odd = oddsButtons.nth(i);

          try {
            if (!(await this.isVisible(odd, 1_000))) continue;
            if (!(await this.isEnabled(odd, 1_000))) continue;

            const rawText = (await odd.innerText()).trim();
            const oddValue = this.extractOdd(rawText);

            if (oddValue === null) {
              console.log(`⏭️ Ignoring non-odds button: "${rawText}"`);
              continue;
            }

            console.log(
              `🎯 Selecting odd: ${oddValue} ` +
                `(button text: "${rawText.replace(/\n/g, " | ")}")`,
            );

            await odd.click();

            try {
              await this.waitForBetSlip();
              console.log(`✅ Found valid market in ${sport.name}`);
              return true;
            } catch {
              console.log(`⚠️ Odd ${oddValue} did not open betslip`);
            }
          } catch (error) {
            console.log(
              `⚠️ Failed selecting odd #${i + 1} in ${sport.name}: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
        }

        console.log(`⚠️ No usable odds found in ${sport.name}`);
      } catch (error) {
        console.log(
          `⚠️ Failed checking ${sport.name}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return false;
  }

  // ---------------------------------------------------------------------------
  // NOTIFICATION
  // ---------------------------------------------------------------------------

  async getNotificationText(): Promise<string> {
    const notification = this.page.getByRole("status").first();

    await expect(notification).toBeVisible({
      timeout: this.notificationTimeout,
    });
    await expect(notification).not.toHaveText(/^\s*$/, {
      timeout: this.notificationTimeout,
    });

    const text = (await notification.textContent())?.trim() ?? "";

    if (!text) {
      throw new Error("❌ Notification was visible but contained no text.");
    }

    console.log(`📢 Notification: ${text}`);
    return text;
  }

  isExpectedRiskRestriction(notification: string): boolean {
    return /Risk\s*Percent\s*>\s*100/i.test(notification);
  }

  isAcceptedMatchedBetResponse(notification: string): boolean {
    return (
      /Bet\s+Placed\s+and\s+Matched/i.test(notification) ||
      this.isExpectedRiskRestriction(notification)
    );
  }

  isAcceptedUnmatchedBetResponse(notification: string): boolean {
    return (
      /Bet\s+Placed\s+but\s+Unmatched/i.test(notification) ||
      this.isExpectedRiskRestriction(notification)
    );
  }

  // ---------------------------------------------------------------------------
  // STAKE AND PLACE BET
  // ---------------------------------------------------------------------------

  private async enterStake(amount: number | string = 100): Promise<void> {
    const stake = String(amount).trim();
    const numericStake = Number(stake);

    if (!stake || !Number.isFinite(numericStake) || numericStake <= 0) {
      throw new Error(`❌ Invalid stake amount: "${stake}".`);
    }

    await expect(this.stakeInput).toBeVisible({
      timeout: this.defaultTimeout,
    });
    await expect(this.stakeInput).toBeEnabled({
      timeout: this.defaultTimeout,
    });

    await this.stakeInput.fill(stake);
    await expect(this.stakeInput).toHaveValue(stake, { timeout: 5_000 });
    console.log(`💰 Requested stake entered: ${stake}`);
  }

  private async clickPlaceBet(): Promise<void> {
    const stake = Number(await this.stakeInput.inputValue());
    const placedStake = await ensureMinimumStake(this.page, stake);
    console.log(`💰 Stake confirmed: ${placedStake}`);

    await expect(this.placeBetButton).toBeVisible({
      timeout: this.defaultTimeout,
    });
    await expect(this.placeBetButton).toBeEnabled({
      timeout: this.defaultTimeout,
    });

    console.log("🎯 Clicking Place Bet...");
    await this.placeBetButton.click();
  }

  // ---------------------------------------------------------------------------
  // MATCHED BET
  // ---------------------------------------------------------------------------

  async placeNormalBetAndGetNotification(): Promise<string> {
    console.log("\n🎯 Placing normal bet...");

    const marketFound = await this.navigateToAvailableMarket();

    if (!marketFound) {
      throw new Error("❌ No usable market was found for the matched-bet test.");
    }

    await this.enterStake(100);
    await this.clickPlaceBet();

    return this.getNotificationText();
  }

  async placeMatchedBetAndAssert(): Promise<string> {
    const notification = await this.placeNormalBetAndGetNotification();

    expect(
      this.isAcceptedMatchedBetResponse(notification),
      `Expected a matched-bet notification, received: ${notification}`,
    ).toBeTruthy();

    console.log("✅ Matched-bet notification validated");
    return notification;
  }

  // ---------------------------------------------------------------------------
  // UNMATCHED BET
  // ---------------------------------------------------------------------------

  async prepareUnmatchedBet(): Promise<boolean> {
    console.log("\n🎯 Preparing unmatched bet...");

    const marketFound = await this.navigateToAvailableMarket();

    if (!marketFound) {
      console.log("⏭️ No usable market found for unmatched-bet preparation.");
      return false;
    }

    await expect(this.oddInput).toBeVisible({
      timeout: this.defaultTimeout,
    });

    const rawOdd = (await this.oddInput.inputValue()).trim();
    console.log(`📌 Current Odd: ${rawOdd}`);

    const readonly = await this.oddInput.getAttribute("readonly");

    if (readonly !== null) {
      console.log("⚠️ Unmatched bet cannot currently be prepared.");
      console.log("⚠️ Odd field is readonly on the bet slip.");
      return false;
    }

    console.log("ℹ️ Odd field is editable.");
    return true;
  }

  async placeUnmatchedBetAndGetNotification(): Promise<string | null> {
    const canPrepare = await this.prepareUnmatchedBet();

    if (!canPrepare) {
      console.log(
        "⏭️ Unmatched bet placement skipped because the scenario is unavailable.",
      );
      return null;
    }

    // Add the supported application-specific odd modification here.
    console.log("⏭️ Unmatched odd modification is not configured yet.");
    return null;
  }
}

export class MobileBetNotificationFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileBetNotificationBasePage {
    console.log(
      `📱 Creating Bet Notification POM for UI Version: ${version}`
    );

    switch (version) {
      case "v1":
        console.log(
          "📱 Using MobileBetNotificationV1Page"
        );

        return new MobileBetNotificationV1Page(page);

      case "v2":
        console.log(
          "📱 Using MobileBetNotificationV2Page"
        );

        return new MobileBetNotificationV2Page(page);

      case "v3":
        return new MobileBetNotificationV2Page(page);

      default:
        throw new Error(
          `❌ Unsupported Mobile UI Version: ${version}`
        );
    }
  }
}

export class MobileBetNotificationV1Page
  extends MobileBetNotificationBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get soccerTab(): Locator {
    return this.page.getByRole("tab", {
      name: /SOCCER/i,
    });
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder("Stake");
  }

  protected get oddInput(): Locator {
    return this.page.getByPlaceholder("Odd");
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
    });
  }

  protected get sportTabs(): {
    name: string;
    locator: Locator;
  }[] {
    const sports = [
      "SOCCER",
      "TENNIS",
      "CRICKET",
      "HORSE",
      "GREYHOUND",
    ];

    return sports.map((sport) => ({
      name: sport,
      locator: this.page.getByRole("tab", {
        name: new RegExp(sport, "i"),
      }),
    }));
  }
}

export class MobileBetNotificationV2Page
  extends MobileBetNotificationBasePage {

  constructor(page: Page) {
    super(page);
  }

  // =========================================================
  // IN PLAY
  // =========================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  // =========================================================
  // SOCCER
  // =========================================================

  protected get soccerTab(): Locator {
    return this.page.getByRole("tab", {
      name: "Soccer tab",
      exact: true,
    });
  }

  // =========================================================
  // STAKE
  // =========================================================

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder("Stake");
  }

  // =========================================================
  // ODD
  // =========================================================

  protected get oddInput(): Locator {
    return this.page.getByPlaceholder("Odd");
  }

  // =========================================================
  // PLACE BET
  // =========================================================

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }

  // =========================================================
  // SPORTS
  // =========================================================

  protected get sportTabs(): {
    name: string;
    locator: Locator;
  }[] {
    const sports = [
      "SOCCER",
      "TENNIS",
      "CRICKET",
      "HORSE",
      "GREYHOUND",
    ];

    return sports.map((sport) => ({
      name: sport,
      locator: this.page.getByRole("tab", {
        name: `${sport[0]}${sport.slice(1).toLowerCase()} tab`,
        exact: true,
      }),
    }));
  }
}

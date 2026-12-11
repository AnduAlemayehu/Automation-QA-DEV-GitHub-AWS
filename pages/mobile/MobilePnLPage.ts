import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobilePnLBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Version-specific locator
   */
  protected abstract get inPlayButton(): Locator;

  /**
   * Verify Mobile Home page is loaded
   */
  async verifyPageLoaded() {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });
  }

  /**
   * Navigate to In Play
   */
  async navigateToInPlay() {
    await this.inPlayButton.click();

    await expect(
      this.page.getByRole("tab", {
        name: /SOCCER/i,
      }),
    ).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ In Play page loaded");
  }

  /**
   * Try to select an available odd from the current event.
   */
  async trySelectOdd(): Promise<boolean> {
    const markets = this.page.locator(
      "app-odds-market-block",
    );

    try {
      await expect(markets.first()).toBeAttached({
        timeout: 10000,
      });
    } catch {
      console.log(
        "⚠️ No odds market component found",
      );

      return false;
    }

    const marketCount = await markets.count();

    console.log(
      `📊 Markets found: ${marketCount}`,
    );

    if (marketCount === 0) {
      return false;
    }

    for (let m = 0; m < marketCount; m++) {
      const market = markets.nth(m);

      const cells = market.locator("app-cell");

      const cellCount = await cells.count();

      console.log(
        `   Market ${m + 1}: ${cellCount} cells`,
      );

      for (let i = 0; i < cellCount; i++) {
        const cell = cells.nth(i);

        const odd = await cell
          .getAttribute("ng-reflect-odd")
          .catch(() => null);

        if (!odd || odd === "-" || odd === "0") {
          continue;
        }

        const button = cell.locator("button").first();

        if (
          !(await button
            .isVisible()
            .catch(() => false))
        ) {
          continue;
        }

        if (
          !(await button
            .isEnabled()
            .catch(() => false))
        ) {
          continue;
        }

        console.log(
          `🎯 Available odd found: ${odd}`,
        );

        await button.click();

        await expect(
          this.page.getByPlaceholder("Stake"),
        ).toBeVisible({
          timeout: 5000,
        });

        console.log("✅ Odd selected");

        return true;
      }
    }

    console.log(
      "⚠️ Market exists, but no selectable odd is currently available",
    );

    return false;
  }

  /**
   * Find an active market with an available odd.
   *
   * Returns:
   * true  = usable market found and odd selected
   * false = no usable market currently available
   */
  async findAvailableMarketWithOdd(): Promise<boolean> {
    const sports = [
      "SOCCER",
      "TENNIS",
      "CRICKET",
      "HORSE",
      "GREYHOUND",
    ];

    for (const sport of sports) {
      console.log(`\n🏆 Checking ${sport}`);

      const sportTab = this.page.getByRole("tab", {
        name: new RegExp(sport, "i"),
      });

      if (
        !(await sportTab
          .isVisible()
          .catch(() => false))
      ) {
        console.log(
          `⚠️ ${sport} tab not available`,
        );

        continue;
      }

      await sportTab.click();

      await this.page.waitForTimeout(2000);

      const events = this.page.locator(
        "app-game-row",
      );

      const eventCount = await events.count();

      if (eventCount === 0) {
        console.log(
          `⚠️ ${sport}: No events`,
        );

        continue;
      }

      console.log(
        `📊 ${sport}: ${eventCount} events`,
      );

      for (let i = 0; i < eventCount; i++) {
        console.log(
          `🔎 Trying ${sport} event ${i + 1}/${eventCount}`,
        );

        try {
          const event = this.page
            .locator("app-game-row")
            .nth(i);

          await expect(event).toBeVisible({
            timeout: 10000,
          });

          await event.click();

          /*
           * Allow the event/market page to render.
           */
          await this.page.waitForTimeout(2500);

          const markets = this.page.locator(
            "app-odds-market-block",
          );

          const marketAttached = await markets
            .first()
            .waitFor({
              state: "attached",
              timeout: 10000,
            })
            .then(() => true)
            .catch(() => false);

          if (!marketAttached) {
            console.log(
              `⚠️ ${sport} event ${i + 1}: No market component rendered`,
            );

            await this.returnToEventList();

            continue;
          }

          const marketCount =
            await markets.count();

          console.log(
            `📈 ${sport} event ${i + 1}: ${marketCount} market(s) found`,
          );

          const oddSelected =
            await this.trySelectOdd();

          if (oddSelected) {
            console.log(
              `✅ ${sport} event ${i + 1}: Active market found`,
            );

            return true;
          }

          console.log(
            `⚠️ ${sport} event ${i + 1}: Market exists but no selectable odds`,
          );

          await this.returnToEventList();

        } catch (error) {
          console.log(
            `⚠️ ${sport} event ${i + 1}: Could not process event`,
          );

          console.log(
            `   Reason: ${
              error instanceof Error
                ? error.message
                : String(error)
            }`,
          );

          await this.returnToEventList();

          continue;
        }
      }
    }

    console.log(
      "\n⚠️ No active market with selectable odds found",
    );

    return false;
  }

  /**
   * Safely return from event/market page to event list.
   */
  protected async returnToEventList() {
    if (this.page.isClosed()) {
      console.log(
        "⚠️ Page already closed - cannot navigate back",
      );

      return;
    }

    /*
     * First try application Back button.
     */
    try {
      const backButton =
        this.page.getByRole("button", {
          name: /Back/i,
        });

      if (
        await backButton
          .isVisible()
          .catch(() => false)
      ) {
        await backButton.click({
          timeout: 5000,
        });

        console.log(
          "↩️ Returned to event list",
        );

        await this.waitForEventList();

        return;
      }
    } catch {
      console.log(
        "⚠️ Application Back button unavailable",
      );
    }

    /*
     * Fallback to browser history.
     */
    if (this.page.isClosed()) {
      return;
    }

    try {
      await this.page.goBack({
        waitUntil: "domcontentloaded",
        timeout: 5000,
      });

      console.log(
        "↩️ Returned using browser history",
      );

      await this.waitForEventList();

    } catch {
      console.log(
        "⚠️ Browser history navigation failed",
      );
    }
  }

  /**
   * Wait until event list is available again.
   */
  private async waitForEventList() {
    await this.page
      .locator("app-game-row")
      .first()
      .waitFor({
        state: "attached",
        timeout: 5000,
      })
      .catch(() => {});

    await this.page.waitForTimeout(1000);
  }

  /**
   * Place bet and validate the backend response.
   *
   * Returns:
   * true  = bet successfully placed
   * false = accepted backend/environment condition
   */

protected get placeBetButton(): Locator {
  return this.page.getByRole("button", {
    name: "Place Bet",
    exact: true,
  });
}

async placeBet(stakeAmount: string): Promise<boolean> {
  const stake = this.page.getByPlaceholder("Stake");

  await expect(stake).toBeVisible({
    timeout: 10000,
  });

  await stake.fill(stakeAmount);
  const placedStake = await ensureMinimumStake(
    this.page,
    Number(stakeAmount),
  );

  console.log(`💰 Stake entered: ${placedStake}`);

  await expect(this.placeBetButton).toBeVisible({
    timeout: 10000,
  });

  await expect(this.placeBetButton).toBeEnabled({
    timeout: 10000,
  });

  console.log("🎯 Clicking Place Bet...");

  await this.placeBetButton.click();

  return await this.verifyPlacementSuccessful();
}



  /**
   * Verify bet placement response.
   *
   * NORMAL:
   *   Bet Placed and Matched
   *   Bet Placed but Unmatched
   *
   * ACCEPTED BACKEND CONDITION:
   *   Risk Percent > 100
   *
   * UNEXPECTED:
   *   Anything else
   */
  async verifyPlacementSuccessful(): Promise<boolean> {
    /*
     * Current application uses role=status for
     * toast/notification responses.
     */
    const status =
      this.page
        .getByRole("status")
        .filter({
          hasText: /Bet\s+Placed\s+(?:and\s+Matched|but\s+Unmatched)|Risk Percent\s*>\s*100/i,
        });

    await expect(status).toBeVisible({
      timeout: 30000,
    });

    const message = (
      await status.innerText()
    ).trim();

    console.log(
      `📢 Placement response: ${message}`,
    );

    /*
     * ----------------------------------------------------------
     * NORMAL SUCCESS
     * ----------------------------------------------------------
     */

    if (
      /Bet\s+Placed\s+and\s+Matched/i.test(
        message,
      ) ||
      /Bet\s+Placed\s+but\s+Unmatched/i.test(
        message,
      )
    ) {
      console.log(
        `✅ Placement successful: ${message}`,
      );

      return true;
    }

    /*
     * ----------------------------------------------------------
     * BACKEND CONFIGURATION / RISK WARNING
     * ----------------------------------------------------------
     *
     * Example:
     *
     * Failed: db error: ERROR: [87246]
     * Risk Percent > 100
     *
     * This is treated as an accepted environment
     * condition, not a Playwright test failure.
     */

    if (
      /Risk\s+Percent\s*>\s*100/i.test(
        message,
      )
    ) {
      console.warn(
        `⚠️ Bet placement backend response: ${message}`,
      );

      console.warn(
        "⚠️ Bet was not created because Risk Percent > 100.",
      );

      console.warn(
        "⚠️ PnL validation will not continue because there is no valid open bet.",
      );

      console.warn(
        "⚠️ This is an accepted backend/environment condition.",
      );

      return false;
    }

    /*
     * ----------------------------------------------------------
     * OTHER UNEXPECTED RESPONSE
     * ----------------------------------------------------------
     */

    throw new Error(
      `❌ Unexpected bet placement response: ${message}`,
    );
  }

  /**
   * Verify PnL displayed on market
   */
  async verifyMarketPnL() {
    const pnl = this.page.locator(
      "ion-text.profit, ion-text.loss",
    );

    await expect(pnl.first()).toBeVisible({
      timeout: 15000,
    });

    const values =
      await pnl.allTextContents();

    console.log(
      "📊 Market PnL:",
      values,
    );

    expect(values.length).toBeGreaterThan(0);
  }

  /**
   * Open PnL details
   */
  async openPnLDetails() {
    const marketRow = this.page
      .locator(
        ".flex.justify-start.items-center",
      )
      .first();

    await expect(marketRow).toBeVisible({
      timeout: 15000,
    });

    await marketRow.click();
  }

  /**
   * Verify PnL number format
   */
  async verifyBetPnLFormat() {
    const pnl = this.page.locator(
      "ion-text.profit, ion-text.loss",
    );

    const values =
      await pnl.allTextContents();

    for (const value of values) {
      expect(value.trim()).toMatch(
        /^[+-]?\d+(,\d{3})*(\.\d+)?$/,
      );
    }
  }
}

export class MobilePnLFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobilePnLBasePage {
    switch (version) {
      case "v1":
        return new MobilePnLV1Page(page);

      case "v2":
        return new MobilePnLV2Page(page);

      case "v3":
        return new MobilePnLV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`,
        );
    }
  }
}

export class MobilePnLV1Page extends MobilePnLBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }
}

export class MobilePnLV2Page extends MobilePnLBasePage {
  constructor(page: Page) {
    super(page);
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get placeBetButton(): Locator 
  { return this.page.locator( ".exchange-compact-place-bet__actions button.is-place" ); }
}

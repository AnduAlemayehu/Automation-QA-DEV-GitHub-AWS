import { expect, Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileBackOddsValidationBasePage {
  protected readonly page: Page;

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get menuButton(): Locator;

  // ============================================================
  // COMMON LOCATORS
  // ============================================================

  protected get sportsMenu(): Locator {
    return this.page.getByText("Sports", {
      exact: true,
    });
  }

  protected get horseRacingMenu(): Locator {
    return this.page.getByText("Horse Racing", {
      exact: true,
    });
  }

  protected get backHeader(): Locator {
    return this.page
      .locator("p", {
        hasText: "Back",
      })
      .first();
  }

  protected get backCells(): Locator {
    return this.page.locator('app-cell[type="BACK"]:visible');
  }

  protected get layCells(): Locator {
    return this.page.locator('app-cell[type="LAY"]:visible');
  }

  protected get eventButtons(): Locator {
    return this.page.getByRole("button").filter({
      hasText: /\(.*\)/,
    });
  }

  constructor(page: Page) {
    this.page = page;
  }

  // ============================================================
  // VERIFY PAGE
  // ============================================================

  async verifyPageLoaded(): Promise<void> {
    console.log("🔎 Verifying mobile page...");

    await expect(this.menuButton).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ Mobile page loaded");
  }

  // ============================================================
  // OPEN HORSE RACING MARKET
  // ============================================================

  async openHorseRacingMarket(
    country: string,
    eventName?: string,
  ): Promise<boolean> {
    console.log(`🐎 Opening Horse Racing market: ${country}`);

    // ----------------------------------------------------------
    // OPEN MENU
    // ----------------------------------------------------------

    await this.menuButton.click();

    // ----------------------------------------------------------
    // SPORTS
    // ----------------------------------------------------------

    await expect(this.sportsMenu).toBeVisible({
      timeout: 10000,
    });

    await this.sportsMenu.click();

    // ----------------------------------------------------------
    // HORSE RACING
    // ----------------------------------------------------------

    await expect(this.horseRacingMenu).toBeVisible({
      timeout: 10000,
    });

    await this.horseRacingMenu.click();

    // ----------------------------------------------------------
    // COUNTRY
    // ----------------------------------------------------------

    const countryLocator = this.page.getByText(country, {
      exact: true,
    });

    const countryAvailable = await countryLocator
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (!countryAvailable) {
      console.warn(
        `⚠️ No ${country} Horse Racing market is currently available; skipping this market.`,
      );
      return false;
    }

    await countryLocator.click();

    // ----------------------------------------------------------
    // WAIT FOR EVENTS
    // ----------------------------------------------------------

    const eventAvailable = await this.eventButtons
      .first()
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (!eventAvailable) {
      console.warn(
        `⚠️ No events are currently available for ${country} Horse Racing.`,
      );
      return false;
    }

    // ----------------------------------------------------------
    // OPEN SPECIFIC EVENT
    // ----------------------------------------------------------

    if (eventName) {
      const event = this.eventButtons
        .filter({
          hasText: eventName,
        })
        .first();

      const eventExists = await event.count();

      if (eventExists > 0) {
        console.log(`🐎 Opening event: ${eventName}`);

        await event.click();
      } else {
        console.log(
          `⚠️ Event "${eventName}" not found. ` +
            `Opening first available event.`,
        );

        await this.eventButtons.first().click();
      }
    } else {
      console.log(
        "🐎 No specific event requested. " + "Opening first available event.",
      );

      await this.eventButtons.first().click();
    }

    // ----------------------------------------------------------
    // WAIT FOR BACK ODDS
    // ----------------------------------------------------------

    await expect(this.backCells.first()).toBeAttached({
      timeout: 15000,
    });

    console.log(`✅ ${country} Horse Racing market opened`);
    return true;
  }

  // ============================================================
  // VALIDATE BACK ODDS ONLY
  // ============================================================

  async validateOnlyBackOddsDisplayed(): Promise<void> {
    console.log("\n========== BACK ODDS VALIDATION ==========");

    // ----------------------------------------------------------
    // BACK HEADER
    // ----------------------------------------------------------

    await expect(this.backHeader).toBeVisible({
      timeout: 10000,
    });

    console.log("✅ BACK HEADER DISPLAYED");

    // ----------------------------------------------------------
    // BACK ODDS
    // ----------------------------------------------------------

    const backCount = await this.backCells.count();

    expect(
      backCount,
      "Expected at least one visible Back Odds cell",
    ).toBeGreaterThan(0);

    console.log(`✅ VISIBLE BACK ODDS FOUND: ${backCount}`);

    // ----------------------------------------------------------
    // LAY ODDS
    // ----------------------------------------------------------

    const layCount = await this.layCells.count();

    expect(layCount, "Lay Odds should not be displayed").toBe(0);

    console.log("✅ LAY ODDS NOT DISPLAYED");
  }

  // ============================================================
  // RETURN TO HORSE RACING HOME
  // ============================================================

  async returnToHorseRacingHome(): Promise<void> {
    console.log("🔙 Returning to Horse Racing home");

    // ----------------------------------------------------------
    // OPEN MENU
    // ----------------------------------------------------------

    await this.menuButton.click();

    // ----------------------------------------------------------
    // SPORTS
    // ----------------------------------------------------------

    await expect(this.sportsMenu).toBeVisible({
      timeout: 10000,
    });

    await this.sportsMenu.click();

    // ----------------------------------------------------------
    // HORSE RACING
    // ----------------------------------------------------------

    await expect(this.horseRacingMenu).toBeVisible({
      timeout: 10000,
    });

    await this.horseRacingMenu.click();

    console.log("✅ Returned to Horse Racing home");
  }

  // ============================================================
  // COMPLETE BACK ODDS FLOW
  // ============================================================

  async validateBackOddsFlow(): Promise<void> {
    console.log("\n🚀 START BACK ODDS VALIDATION FLOW\n");

    // ----------------------------------------------------------
    // VERIFY PAGE
    // ----------------------------------------------------------

    await this.verifyPageLoaded();

    // ----------------------------------------------------------
    // HORSE RACING MARKETS
    // ----------------------------------------------------------

    const horseMarkets = [
      {
        country: "AUS",
        event: "Bairnsdale (AUS)",
      },
      {
        country: "FRA",
      },
      {
        country: "GB",
      },
    ];

    // ----------------------------------------------------------
    // VALIDATE EACH MARKET
    // ----------------------------------------------------------

    let validatedMarkets = 0;
    for (const market of horseMarkets) {
      console.log(`\n🐎 VALIDATING ${market.country} MARKET\n`);

      const marketOpened = await this.openHorseRacingMarket(
        market.country,
        market.event,
      );
      if (!marketOpened) continue;

      await this.validateOnlyBackOddsDisplayed();
      validatedMarkets += 1;

      await this.returnToHorseRacingHome();
    }

    expect(
      validatedMarkets,
      "No Horse Racing market was available to validate.",
    ).toBeGreaterThan(0);

    console.log("\n🎉 BACK ODDS VALIDATION PASSED\n");
  }
}

export class MobileBackOddsValidationFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileBackOddsValidationBasePage {

    switch (version) {
      case "v1":
        console.log("🔧 Using Mobile Back Odds V1 POM");

        return new MobileBackOddsValidationV1Page(page);

      case "v2":
        console.log("🔧 Using Mobile Back Odds V2 POM");

        return new MobileBackOddsValidationV2Page(page);

      case "v3":
        return new MobileBackOddsValidationV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`
        );
    }
  }
}

export class MobileBackOddsValidationV1Page
  extends MobileBackOddsValidationBasePage {

  // ============================================================
  // V1 MENU LOCATOR
  // ============================================================

  protected get menuButton(): Locator {
    return this.page.getByRole("button", {
      name: "menu",
    });
  }
}

export class MobileBackOddsValidationV2Page
  extends MobileBackOddsValidationBasePage {

  // ============================================================
  // V2 MENU LOCATOR
  // ============================================================

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button:visible').first();
  }
}

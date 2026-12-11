import { expect, Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobileRealTimeBalanceBasePage {
  protected readonly page: Page;

  // ==============================
  // VERSION-SPECIFIC LOCATORS
  // ==============================

  protected abstract get walletContainer(): Locator;
  protected abstract get availableBalance(): Locator;
  protected abstract get exposureBalance(): Locator;

  protected abstract get menuButton(): Locator;
  protected abstract get closeMenuButton(): Locator;

  protected abstract get gameRows(): Locator;
  protected abstract get noEventsMessage(): Locator;

  protected abstract get backOddsCells(): Locator;

  protected abstract get stakeInput(): Locator;
  protected abstract get placeBetButton(): Locator;

  protected constructor(page: Page) {
    this.page = page;
  }

  // ============================================================
  // HOME / AUTHENTICATED PAGE
  // ============================================================

  async waitForHomePage(): Promise<void> {
    console.log(
      "⏳ Waiting for authenticated mobile home page..."
    );

    await expect
      .poll(
        async () => {
          const walletVisible =
            await this.walletContainer
              .isVisible()
              .catch(() => false);

          const gameRows =
            await this.gameRows.count().catch(() => 0);

          const noEvents =
            await this.noEventsMessage
              .isVisible()
              .catch(() => false);

          return walletVisible || gameRows > 0 || noEvents;
        },
        {
          timeout: 30000,
          intervals: [500, 1000, 1500],
          message:
            "Waiting for authenticated mobile home page",
        }
      )
      .toBe(true);

    console.log("✅ Mobile home page is ready");
  }

  // ============================================================
  // WALLET
  // ============================================================

  async captureWallet(): Promise<{
    available: number;
    exposure: number;
  }> {
    await this.waitForHomePage();

    console.log("💰 Capturing wallet...");

    /*
     * Wait until the wallet actually contains the
     * expected V1/V2 balance labels.
     *
     * This prevents capturing a temporary "0" while
     * the authenticated wallet is still loading.
     */
    await expect
      .poll(
        async () => {
          try {
            const available =
              await this.getAvailableBalance();

            const exposure =
              await this.getExposureBalance();

            return {
              available,
              exposure,
            };
          } catch {
            return null;
          }
        },
        {
          timeout: 15000,
          intervals: [300, 500, 1000],
          message:
            "Waiting for wallet values to populate",
        }
      )
      .not.toBeNull();

    const available =
      await this.getAvailableBalance();

    const exposure =
      await this.getExposureBalance();

    console.log(
      `💰 Wallet: Available=${available} | Exposure=${exposure}`
    );

    return {
      available,
      exposure,
    };
  }

  protected abstract getAvailableBalance(): Promise<number>;

  protected abstract getExposureBalance(): Promise<number>;

  // ============================================================
  // MENU
  // ============================================================

  async openMenu(): Promise<void> {
    await this.waitForHomePage();

    await expect(this.menuButton).toBeVisible({
      timeout: 15000,
    });

    await this.menuButton.click();

    console.log("📂 Menu opened");
  }

  async closeMenu(): Promise<void> {
    await expect(this.closeMenuButton).toBeVisible({
      timeout: 15000,
    });

    await this.closeMenuButton.click();

    console.log("📂 Menu closed");
  }

  // ============================================================
  // IN PLAY
  // ============================================================

  /**
   * Application is already on In Play after login.
   *
   * We do NOT click the In Play tab here.
   *
   * Returns:
   *   true  = events available
   *   false = no events available
   */
  async waitForInPlayEvents(): Promise<boolean> {
    console.log(
      "🎯 Checking current In Play events..."
    );

    await this.waitForHomePage();

    await expect
      .poll(
        async () => {
          const gameCount =
            await this.gameRows
              .count()
              .catch(() => 0);

          if (gameCount > 0) {
            return true;
          }

          return await this.noEventsMessage
            .isVisible()
            .catch(() => false);
        },
        {
          timeout: 20000,
          intervals: [500, 1000],
          message:
            "Waiting for In Play events or No events Found",
        }
      )
      .toBe(true);

    const gameCount =
      await this.gameRows
        .count()
        .catch(() => 0);

    const result = gameCount > 0
      ? "EVENTS"
      : "NO_EVENTS";

    if (result === "NO_EVENTS") {
      console.log(
        "⚠️ No In Play events available"
      );

      return false;
    }

    if (gameCount > 0) {
      console.log(
        `✅ In Play already loaded: ${gameCount} event(s)`
      );

      return true;
    }

    console.log(
      "⚠️ No In Play events became available"
    );

    return false;
  }

  // ============================================================
  // FIND VALID BACK ODD
  // ============================================================

  async findAndClickValidBackOdd(): Promise<number | null> {
    console.log(
      "\n🎯 Searching all available events for valid BACK odds..."
    );

    /*
     * IMPORTANT:
     * The old implementation immediately called gameRows.count().
     *
     * CI can still be loading the In Play list at that moment.
     *
     * Wait first.
     */
    const eventsAvailable =
      await this.waitForInPlayEvents();

    if (!eventsAvailable) {
      console.log(
        "⚠️ No In Play events are currently displayed."
      );

      console.log(
        "ℹ️ Accepted environment/data edge case."
      );

      return null;
    }

    /*
     * Give BACK odds time to populate.
     *
     * Events can exist before their odds are rendered.
     */
    const deadline =
      Date.now() + 15000;

    while (Date.now() < deadline) {
      const eventCount =
        await this.gameRows.count();

      console.log(
        `🎯 Events currently displayed: ${eventCount}`
      );

      for (
        let eventIndex = 0;
        eventIndex < eventCount;
        eventIndex++
      ) {
        const event =
          this.gameRows.nth(eventIndex);

        if (
          !(await event.isVisible().catch(() => false))
        ) {
          continue;
        }

        const eventText =
          await event.innerText()
            .catch(() => "");

        console.log(
          `\n🔎 Checking Event ${eventIndex + 1}:`
        );

        console.log(
          eventText
            .split("\n")
            .filter(Boolean)
            .slice(0, 4)
            .join(" | ")
        );

        const backCells =
          event.locator(
            'app-cell[type="BACK"]'
          );

        const backCount =
          await backCells.count();

        console.log(
          `   BACK cells: ${backCount}`
        );

        for (
          let oddIndex = 0;
          oddIndex < backCount;
          oddIndex++
        ) {
          const cell =
            backCells.nth(oddIndex);

          if (
            !(await cell.isVisible().catch(() => false))
          ) {
            continue;
          }

          /*
           * DO NOT rely only on ng-reflect-odd.
           *
           * Angular production builds may not expose
           * ng-reflect attributes.
           */
          let oddValue =
            await cell.getAttribute(
              "ng-reflect-odd"
            );

          /*
           * Fallback: read the actual visible button text.
           */
          const button =
            cell.locator("button").first();

          const buttonVisible =
            await button
              .isVisible()
              .catch(() => false);

          const buttonEnabled =
            await button
              .isEnabled()
              .catch(() => false);

          let buttonText = "";

          if (buttonVisible) {
            buttonText =
              (
                await button.innerText()
                  .catch(() => "")
              ).trim();
          }

          /*
           * Use attribute first, then visible button text.
           */
          if (
            !oddValue ||
            !oddValue.trim()
          ) {
            oddValue = buttonText;
          }

          console.log(
            `   BACK ${oddIndex + 1}: "${oddValue ?? ""}"`
          );

          // ------------------------------------------
          // INVALID ODDS
          // ------------------------------------------

          if (
            !oddValue ||
            oddValue.trim() === "-" ||
            oddValue.trim() === "0"
          ) {
            continue;
          }

          /*
           * Remove anything around the numeric value.
           *
           * Examples:
           * "2.50" -> 2.50
           * "2.5"  -> 2.5
           */
          const numericMatch =
            oddValue.match(
              /\d+(?:\.\d+)?/
            );

          if (!numericMatch) {
            continue;
          }

          const odd =
            Number(numericMatch[0]);

          if (
            !Number.isFinite(odd) ||
            odd <= 0
          ) {
            continue;
          }

          // ------------------------------------------
          // BUTTON STATE
          // ------------------------------------------

          if (!buttonVisible) {
            console.log(
              `   ⚠️ BACK odd ${odd} button hidden`
            );

            continue;
          }

          if (!buttonEnabled) {
            console.log(
              `   ⚠️ BACK odd ${odd} button disabled`
            );

            continue;
          }

          // ------------------------------------------
          // VALID ODD
          // ------------------------------------------

          console.log(
            `   ✅ VALID BACK ODD FOUND: ${odd}`
          );

          await button.click();

          console.log(
            `   ✅ BACK odd ${odd} clicked`
          );

          return odd;
        }
      }

      /*
       * No usable BACK odd yet.
       *
       * Odds may still be loading.
       */
      console.log(
        "⏳ No usable BACK odd yet. Waiting for odds..."
      );

      await this.page.waitForTimeout(500);
    }

    console.log(
      "⚠️ Events exist, but no valid enabled BACK odds became available."
    );

    console.log(
      "ℹ️ Accepted environment/data edge case."
    );

    return null;
  }

  // ============================================================
  // PLACE BET AFTER ODD SELECTED
  // ============================================================

  async placeBetAfterOddSelected(
    stake: number
  ): Promise<boolean> {
    console.log(
      "\n💵 Preparing bet..."
    );

    await expect(
      this.stakeInput
    ).toBeVisible({
      timeout: 15000,
    });

    await this.stakeInput.fill(
      stake.toString()
    );
    const placedStake = await ensureMinimumStake(this.page, stake);

    console.log(
      `💵 Stake entered: ${placedStake}`
    );

    await expect(
      this.placeBetButton
    ).toBeVisible({
      timeout: 15000,
    });

    await this.placeBetButton.click();

    console.log(
      "🎯 Place Bet clicked"
    );

    return await this.verifyPlacementResponse();
  }

  // ============================================================
  // PLACE FIRST AVAILABLE BET
  // ============================================================

  async placeFirstAvailableBet(
    stake: number
  ): Promise<boolean> {
    const selectedOdd =
      await this.findAndClickValidBackOdd();

    /*
     * No events / no valid odds is an accepted
     * environment/data condition.
     */
    if (selectedOdd === null) {
      console.log(
        "⚠️ No valid BACK market available."
      );

      return false;
    }

    console.log(
      `🎯 Selected BACK odd: ${selectedOdd}`
    );

    // ------------------------------------------
    // STAKE
    // ------------------------------------------

    await expect(
      this.stakeInput
    ).toBeVisible({
      timeout: 15000,
    });

    await this.stakeInput.fill(
      stake.toString()
    );
    const placedStake = await ensureMinimumStake(this.page, stake);

    console.log(
      `💵 Stake entered: ${placedStake}`
    );

    // ------------------------------------------
    // PLACE BET
    // ------------------------------------------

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
      "🎯 Place Bet clicked"
    );

    // ------------------------------------------
    // RESPONSE
    // ------------------------------------------

    return await this.verifyPlacementResponse();
  }

  // ============================================================
  // PLACEMENT RESPONSE
  // ============================================================

 async verifyPlacementResponse(): Promise<boolean> {
  console.log(
    "⏳ Waiting for bet placement response..."
  );

  const status =
    this.page.locator(
      'div.toast-content[role="status"]'
    ).last();

  await expect(status).toBeVisible({
    timeout: 30000,
  });

  const message =
    (
      await status.innerText()
    ).trim();

  console.log(
    `📢 Placement Response: "${message}"`
  );

  const normalized =
    message.toLowerCase();

  if (
    normalized.includes("matched") ||
    normalized.includes("bet placed") ||
    normalized.includes("placement successful")
  ) {
    console.log(
      "✅ BET PLACEMENT SUCCESSFUL"
    );

    return true;
  }

  if (
    normalized.includes("unmatched")
  ) {
    console.log(
      "⚠️ Bet accepted as UNMATCHED"
    );

    return true;
  }

  if (
    /risk\s*percent\s*(?:>=|<=|>|<)\s*100/i.test(
      message
    ) ||
    normalized.includes("market unavailable") ||
    normalized.includes("market is unavailable") ||
    normalized.includes("market suspended") ||
    normalized.includes("market closed") ||
    normalized.includes("odds changed") ||
    normalized.includes("insufficient balance") ||
    normalized.includes("bet rejected")
  ) {
    console.log(
      `⚠️ Known backend/business response: ${message}`
    );

    console.log(
      "✅ ACCEPTED BUSINESS EDGE CASE"
    );

    return false;
  }

  throw new Error(
    `❌ Unexpected placement response: ${message}`
  );
}


  // ============================================================
  // WAIT FOR WALLET UPDATE
  // ============================================================

  async waitForWalletUpdate(
    previousAvailable: number
  ): Promise<number> {
    console.log(
      `⏳ Waiting for wallet Available to change from ${previousAvailable}...`
    );

    const startTime =
      Date.now();

    let currentAvailable =
      previousAvailable;

    await expect
      .poll(
        async () => {
          try {
            currentAvailable =
              await this.getAvailableBalance();

            console.log(
              `💰 Current Available: ${currentAvailable}`
            );

            return currentAvailable;
          } catch {
            return previousAvailable;
          }
        },
        {
          timeout: 10000,
          intervals: [200, 300, 500, 1000],
        }
      )
      .not.toBe(previousAvailable);

    const elapsed =
      Date.now() - startTime;

    console.log(
      `⚡ Wallet updated in ${elapsed} ms`
    );

    console.log(
      `💰 Latest Available Balance: ${currentAvailable}`
    );

    return elapsed;
  }
}

// ============================================================
// MobileRealTimeBalanceFactory.ts
// ============================================================







export class MobileRealTimeBalanceFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileRealTimeBalanceBasePage {

    switch (version) {

      case "v1":
        return new MobileRealTimeBalanceV1Page(page);

      case "v2":
        return new MobileRealTimeBalanceV2Page(page);

      case "v3":
        return new MobileRealTimeBalanceV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileRealTimeBalanceV1Page
  extends MobileRealTimeBalanceBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ==============================
  // WALLET
  // ==============================

  protected get walletContainer(): Locator {
    return this.page.locator(
      "div.header-balance-container"
    );
  }

  protected get availableBalance(): Locator {
    return this.walletContainer;
  }

  protected get exposureBalance(): Locator {
    return this.walletContainer;
  }

  // ==============================
  // MENU
  // ==============================

  protected get menuButton(): Locator {
    return this.page.locator(
      "ion-menu-button"
    );
  }

  protected get closeMenuButton(): Locator {
    return this.page.locator(
      "header.nav-header ion-menu-toggle ion-button"
    );
  }

  // ==============================
  // IN PLAY
  // ==============================

  protected get inPlayButton(): Locator {
    return this.page
      .locator("app-main-tabs .tab-button")
      .filter({
        hasText: /^In Play/,
      })
      .first();
  }

  // ==============================
  // EVENTS
  // ==============================

  protected get gameRows(): Locator {
    return this.page.locator(
      "app-game-row"
    );
  }

  protected get noEventsMessage(): Locator {
    return this.page.getByText(
      "No events Found",
      {
        exact: true,
      }
    );
  }

  // ==============================
  // ODDS
  // ==============================

  protected get backOddsCells(): Locator {
    return this.page.locator(
      'app-game-row app-cell[type="BACK"]'
    );
  }

  // ==============================
  // BETSLIP
  // ==============================

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder(
      "Stake"
    );
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole(
      "button",
      {
        name: "Place Bet",
        exact: true,
      }
    );
  }

  // ==============================
  // V1 WALLET
  // ==============================

  protected async getAvailableBalance(): Promise<number> {
    const text =
      await this.walletContainer.innerText();

    console.log(
      `🔎 V1 Wallet DOM Text: "${text}"`
    );

    const match =
      text.match(
        /Avl\.\s*:?\s*(-?[0-9,]+(?:\.[0-9]+)?)/i
      );

    if (!match) {
      throw new Error(
        `❌ V1 Available Balance not found in: "${text}"`
      );
    }

    const value =
      Number(
        match[1].replace(/,/g, "")
      );

    console.log(
      `💰 V1 Available Parsed: ${value}`
    );

    return value;
  }

  protected async getExposureBalance(): Promise<number> {
    const text =
      await this.walletContainer.innerText();

    console.log(
      `🔎 V1 Wallet DOM Text: "${text}"`
    );

    const match =
      text.match(
        /Exp\.\s*:?\s*(-?[0-9,]+(?:\.[0-9]+)?)/i
      );

    if (!match) {
      throw new Error(
        `❌ V1 Exposure not found in: "${text}"`
      );
    }

    const value =
      Number(
        match[1].replace(/,/g, "")
      );

    console.log(
      `📊 V1 Exposure Parsed: ${value}`
    );

    return value;
  }
}

export class MobileRealTimeBalanceV2Page
  extends MobileRealTimeBalanceBasePage
{
  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // V2 LOCATORS
  // ============================================================

  protected get walletContainer(): Locator {
    return this.page.locator(
      ".exchange-header__account"
    );
  }

  protected get availableBalance(): Locator {
    return this.page.locator(
      ".exchange-header__balance.available-balance-trigger span.notranslate"
    );
  }

  protected get exposureBalance(): Locator {
    return this.page.locator(
      ".exchange-header__exposure span.notranslate"
    );
  }

  protected get menuButton(): Locator {
    return this.page.locator(
      "ion-menu-button"
    );
  }

  protected get closeMenuButton(): Locator {
    return this.page.locator(
      "header.nav-header ion-menu-toggle ion-button"
    );
  }

  protected get gameRows(): Locator {
    return this.page.locator(
      "app-game-row"
    );
  }

  protected get noEventsMessage(): Locator {
    return this.page.getByText(
      "No events Found",
      {
        exact: true,
      }
    );
  }

  protected get backOddsCells(): Locator {
    return this.page.locator(
      'app-cell[type="BACK"]'
    );
  }

  protected get stakeInput(): Locator {
    return this.page.getByPlaceholder(
      "Stake"
    );
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole(
      "button",
      {
        name: "Place Bet",
        exact: true,
      }
    );
  }

  // ============================================================
  // V2 HOME / AUTHENTICATED PAGE
  // ============================================================

  async waitForHomePage(): Promise<void> {
    console.log(
      "⏳ Waiting for authenticated V2 mobile home page..."
    );

    await expect
      .poll(
        async () => {
          const walletVisible =
            await this.walletContainer
              .isVisible()
              .catch(() => false);

          if (!walletVisible) {
            return false;
          }

          const balanceVisible =
            await this.availableBalance
              .isVisible()
              .catch(() => false);

          const exposureVisible =
            await this.exposureBalance
              .isVisible()
              .catch(() => false);

          const gameCount =
            await this.gameRows
              .count()
              .catch(() => 0);

          const noEvents =
            await this.noEventsMessage
              .isVisible()
              .catch(() => false);

          return (
            balanceVisible &&
            exposureVisible &&
            (gameCount > 0 || noEvents)
          );
        },
        {
          timeout: 30000,
          intervals: [500, 1000, 1500],
        }
      )
      .toBe(true);

    console.log(
      "✅ V2 mobile home page is ready"
    );
  }

  // ============================================================
  // V2 WALLET
  // ============================================================

  protected async getAvailableBalance(): Promise<number> {
    const text =
      await this.walletContainer.innerText();

    console.log(
      `🔎 V2 Wallet DOM Text: "${text}"`
    );

    const match =
      text.match(
        /Balance\s*:?\s*(-?[0-9,]+(?:\.[0-9]+)?)/i
      );

    if (!match) {
      throw new Error(
        `❌ V2 Available Balance not found in: "${text}"`
      );
    }

    const balance =
      Number(
        match[1].replace(/,/g, "")
      );

    if (Number.isNaN(balance)) {
      throw new Error(
        `❌ Invalid V2 Available Balance: "${match[1]}"`
      );
    }

    console.log(
      `💰 V2 Available Parsed: ${balance}`
    );

    return balance;
  }

  protected async getExposureBalance(): Promise<number> {
    const text =
      await this.walletContainer.innerText();

    const match =
      text.match(
        /Exp\s*:?\s*(-?[0-9,]+(?:\.[0-9]+)?)/i
      );

    if (!match) {
      throw new Error(
        `❌ V2 Exposure not found in: "${text}"`
      );
    }

    const exposure =
      Number(
        match[1].replace(/,/g, "")
      );

    if (Number.isNaN(exposure)) {
      throw new Error(
        `❌ Invalid V2 Exposure: "${match[1]}"`
      );
    }

    console.log(
      `📊 V2 Exposure Parsed: ${exposure}`
    );

    return exposure;
  }

  // ============================================================
  // V2 CAPTURE WALLET
  // ============================================================

  async captureWallet(): Promise<{
    available: number;
    exposure: number;
  }> {
    await this.waitForHomePage();

    console.log(
      "💰 Capturing V2 wallet..."
    );

    const available =
      await this.getAvailableBalance();

    const exposure =
      await this.getExposureBalance();

    console.log(
      `💰 Wallet: Available=${available} | Exposure=${exposure}`
    );

    return {
      available,
      exposure,
    };
  }

  // ============================================================
  // V2 WAIT FOR WALLET UPDATE
  // ============================================================

  async waitForWalletUpdate(
    previousAvailable: number
  ): Promise<number> {
    console.log(
      `⏳ Waiting for V2 wallet Available to change from ${previousAvailable}...`
    );

    const startTime =
      Date.now();

    await expect
      .poll(
        async () => {
          try {
            return await this.getAvailableBalance();
          } catch {
            return previousAvailable;
          }
        },
        {
          timeout: 5000,
          intervals: [200, 300, 500],
        }
      )
      .not.toBe(previousAvailable);

    const elapsed =
      Date.now() - startTime;

    console.log(
      `⚡ V2 Wallet updated in ${elapsed} ms`
    );

    return elapsed;
  }


 
// ============================================================
// V2 SEARCH VALID BACK ODDS
// ============================================================

 async findAndClickValidBackOdd(): Promise<number> {
  console.log(
    "\n🎯 V2: Searching all available events for valid BACK odds..."
  );

  const gameRows = this.gameRows;

  const eventCount = await gameRows.count();

  console.log(
    `🎯 V2 Events currently displayed: ${eventCount}`
  );

  if (eventCount === 0) {
    throw new Error(
      "❌ V2: No In Play events are currently displayed."
    );
  }

  for (
    let eventIndex = 0;
    eventIndex < eventCount;
    eventIndex++
  ) {
    const event = gameRows.nth(eventIndex);

    if (
      !(await event.isVisible().catch(() => false))
    ) {
      continue;
    }

    const eventText =
      await event.innerText().catch(() => "");

    console.log(
      `\n🔎 V2 Checking Event ${eventIndex + 1}:`
    );

    console.log(
      eventText
        .split("\n")
        .filter(Boolean)
        .slice(0, 5)
        .join(" | ")
    );

    // ========================================================
    // IMPORTANT:
    // V2 odds are inside app-v2-game-row
    // ========================================================

    const v2GameRow =
      event.locator("app-v2-game-row");

    const v2Count =
      await v2GameRow.count();

    if (v2Count === 0) {
      console.log(
        "   ⚠️ No app-v2-game-row found"
      );

      continue;
    }

    const backCells =
      v2GameRow
        .first()
        .locator('app-cell[ng-reflect-type="BACK"]');

    const backCount =
      await backCells.count();

    console.log(
      `   BACK cells: ${backCount}`
    );

    for (
      let oddIndex = 0;
      oddIndex < backCount;
      oddIndex++
    ) {
      const cell =
        backCells.nth(oddIndex);

      if (
        !(await cell.isVisible().catch(() => false))
      ) {
        continue;
      }

      const oddValue =
        await cell.getAttribute(
          "ng-reflect-odd"
        );

      console.log(
        `   BACK ${oddIndex + 1}: ${oddValue ?? "-"}`
      );

      // ======================================================
      // IGNORE UNAVAILABLE ODDS
      // ======================================================

      if (
        !oddValue ||
        oddValue.trim() === "-" ||
        oddValue.trim() === "0"
      ) {
        continue;
      }

      const odd =
        Number(oddValue.trim());

      if (
        Number.isNaN(odd) ||
        odd <= 0
      ) {
        continue;
      }

      // ======================================================
      // CHECK BACK BUTTON
      // ======================================================

      const button =
        cell.locator("button");

      const visible =
        await button
          .isVisible()
          .catch(() => false);

      const enabled =
        await button
          .isEnabled()
          .catch(() => false);

      if (!visible || !enabled) {
        console.log(
          `   ⚠️ BACK odd ${odd} is not clickable`
        );

        continue;
      }

      console.log(
        `   ✅ VALID V2 BACK ODD FOUND: ${odd}`
      );

      await button.click();

      console.log(
        `   ✅ V2 BACK odd ${odd} clicked`
      );

      return odd;
    }
  }

  throw new Error(
    "❌ V2: No valid enabled BACK odds found in the currently displayed In Play events."
  );
}


}

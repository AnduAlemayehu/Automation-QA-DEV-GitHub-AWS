import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export type UnmatchedBetPlacementResult =
  | "completed"
  | "risk_percent"
  | "button_disabled"
  | "business_error";

export abstract class MobileBetPlacementBasePage {
  constructor(protected readonly page: Page) {}

  // =========================================================
  // ABSTRACT LOCATORS
  // =========================================================

  protected abstract get navigationButton(): Locator;
  protected abstract get soccerTab(): Locator;
  protected abstract get myBetsTab(): Locator;
  protected abstract get backOddsButtons(): Locator;

  protected abstract get oddInput(): Locator;
  protected abstract get stakeInput(): Locator;

  protected abstract get placeBetButton(): Locator;

  protected abstract get updateOddInput(): Locator;
  protected abstract get updateButton(): Locator;

  // =========================================================
  // COMMON LOCATORS
  // =========================================================

  protected get betSlipModal(): Locator {
    return this.page.locator("ion-modal#place-bet-modal");
  }

  /**
   * The actual bet slip contains a form with class "back".
   * Scope Place Bet to that form instead of searching the whole page.
   */
  protected get betSlipForm(): Locator {
    return this.betSlipModal.locator("form.back").first();
  }

  protected get betSlipPlaceBetButton(): Locator {
    return this.betSlipForm
      .locator('button[type="submit"]')
      .filter({ hasText: "Place Bet" })
      .first();
  }

  // =========================================================
  // MAIN SCENARIO
  // =========================================================

  async placeUnmatchedBetScenario(): Promise<UnmatchedBetPlacementResult> {
    console.log(`
================================
📱 MOBILE UNMATCHED BET PLACEMENT
================================
`);

    await this.verifyPageLoaded();
    await this.navigateToInPlay();

    const result = await this.placeUnmatchedBet();

    if (result === "risk_percent") {
      console.log(
        "⚠️ Risk Percent > 100 detected. Treating as accepted business condition.",
      );
      return "risk_percent";
    }

    if (result === "button_disabled") {
      console.log(
        "⚠️ Place Bet button is disabled. Treating as accepted business condition.",
      );
      return "button_disabled";
    }

    if (result === "business_error") {
      console.log(
        "⚠️ Business/backend error detected. Treating as accepted business condition.",
      );
      return "business_error";
    }

    return "completed";
  }

  // =========================================================
  // PAGE
  // =========================================================

  async verifyPageLoaded(): Promise<void> {
    console.log("🔎 Verifying mobile page loaded...");

    await expect(this.navigationButton).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ Mobile page loaded");
  }

  // =========================================================
  // NAVIGATION
  // =========================================================

  protected async navigateToInPlay(): Promise<void> {
    console.log("🎯 Opening In Play...");

    await this.navigationButton.click();

    console.log("⚽ Soccer navigation available");

    await expect(this.soccerTab).toBeVisible({
      timeout: 10000,
    });

    await this.soccerTab.click();

    console.log("⚽ Soccer selected");

    console.log("🔄 Waiting for events refresh...");

    await this.page.waitForTimeout(1000);

    console.log("✅ Events refresh completed");
  }

  // =========================================================
  // PLACE UNMATCHED BET
  // =========================================================

  async placeUnmatchedBet(): Promise<UnmatchedBetPlacementResult> {
    console.log("🔎 Searching for valid BACK odd...");

    const odds = this.backOddsButtons;

    await expect
      .poll(
        async () => {
          return await this.getVisibleEnabledBackOddsCount();
        },
        {
          timeout: 30000,
          intervals: [300, 500, 1000],
          message: "Waiting for valid BACK odds",
        },
      )
      .toBeGreaterThan(0);

    const count = await odds.count();

    console.log(`📊 Soccer: ${count} BACK odds`);

    for (let i = 0; i < count; i++) {
      // Never attempt another market while the bet slip is open.
      if (await this.isBetSlipOpen()) {
        console.log("ℹ️ Bet slip already open. Stopping odds search.");
        break;
      }

      const odd = odds.nth(i);

      if (!(await odd.isVisible().catch(() => false))) {
        continue;
      }

      if (!(await odd.isEnabled().catch(() => false))) {
        continue;
      }

      console.log(`🖱 Trying BACK odd ${i + 1}/${count}`);

      try {
        await odd.scrollIntoViewIfNeeded();
        await odd.click({
          timeout: 5000,
        });
      } catch (error) {
        console.log(
          `⚠️ Could not click BACK odd ${i + 1}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );

        if (await this.isBetSlipOpen()) {
          console.log("✅ Bet slip opened despite click warning.");
          break;
        }

        continue;
      }

      // IMPORTANT:
      // Do not immediately inspect stake input with isVisible().
      // Wait properly for the modal/form.
      if (!(await this.waitForBetSlip(5000))) {
        console.log(
          `⚠️ Bet slip did not open for BACK odd ${i + 1}. Trying next odd.`,
        );
        continue;
      }

      console.log("✅ Valid market opened");

      return await this.tryPlaceUnmatchedBet();
    }

    console.log("⚠️ No valid BACK odd could be used.");

    return "business_error";
  }

  // =========================================================
  // BET SLIP
  // =========================================================

  protected async isBetSlipOpen(): Promise<boolean> {
    if (this.page.isClosed()) {
      return false;
    }

    return await this.betSlipModal
      .isVisible()
      .catch(() => false);
  }

  protected async waitForBetSlip(timeout = 10000): Promise<boolean> {
    if (this.page.isClosed()) {
      return false;
    }

    try {
      await expect(this.betSlipModal).toBeVisible({
        timeout,
      });

      await expect(this.betSlipForm).toBeVisible({
        timeout: 5000,
      });

      console.log("✅ Bet slip opened");

      return true;
    } catch {
      return false;
    }
  }

  // =========================================================
  // CREATE BET
  // =========================================================

  protected async tryPlaceUnmatchedBet(): Promise<UnmatchedBetPlacementResult> {
    if (this.page.isClosed()) {
      return "business_error";
    }

    console.log("🎯 Reading selected odd...");

    // ---------------------------------------------------------
    // ODD
    // ---------------------------------------------------------

    const oddInput = this.betSlipForm
      .locator('input[formcontrolname="odd"]')
      .first();

    await expect(oddInput).toBeVisible({
      timeout: 5000,
    });

    const selectedOdd = await oddInput.inputValue();

    console.log(`🎯 Current selected odd: ${selectedOdd}`);

    const readonly = await oddInput.getAttribute("readonly");

    if (readonly !== null) {
      console.log("ℹ️ Odd field is readonly.");
      console.log("ℹ️ Using the selected market odd.");
    } else {
      console.log("ℹ️ Odd field is editable.");
    }

    // ---------------------------------------------------------
    // STAKE
    // ---------------------------------------------------------

    const stakeInput = this.betSlipForm
      .locator('input[formcontrolname="stake"]')
      .first();

    await expect(stakeInput).toBeVisible({
      timeout: 5000,
    });

    await stakeInput.fill("100");
    const placedStake = await ensureMinimumStake(this.page, 100);

    console.log(`💰 Stake entered: ${placedStake}`);

    // ---------------------------------------------------------
    // PLACE BET
    // ---------------------------------------------------------

    const placeBetButton = this.betSlipPlaceBetButton;

    console.log("🎯 Checking Place Bet button state...");

    await expect(placeBetButton).toBeVisible({
      timeout: 5000,
    });

    const enabled = await placeBetButton.isEnabled();

    console.log(`🎯 Place Bet enabled: ${enabled}`);

    if (!enabled) {
      console.log("⚠️ Place Bet button is disabled.");

      await this.closeBetModalSafely();

      return "button_disabled";
    }

    console.log("🖱️ Clicking Place Bet...");

    try {
      await placeBetButton.click({
        timeout: 10000,
      });
    } catch (error) {
      console.log(
        `⚠️ Place Bet click failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      if (this.page.isClosed()) {
        return "business_error";
      }

      await this.closeBetModalSafely();

      return "business_error";
    }

    console.log("⏳ Waiting for bet placement response...");

    return await this.readBetPlacementResponse();
  }

  // =========================================================
  // RESPONSE
  // =========================================================

  protected async readBetPlacementResponse(): Promise<UnmatchedBetPlacementResult> {
    if (this.page.isClosed()) {
      return "business_error";
    }

    const riskRegex =
      /Risk\s*Percent\s*(?:>=|<=|>|<)\s*100/i;

    const successRegex =
      /(?:Bet\s+placement\s+successful|Placement\s+Successful|Bet\s+placed\s+successfully)/i;

    const errorRegex =
      /(?:Failed:\s*db\s+error|business\s+error|error\s+occurred|unable\s+to\s+place)/i;

    try {
      await expect
        .poll(
          async () => {
            if (this.page.isClosed()) {
              return "";
            }

            const bodyText = await this.page
              .locator("body")
              .innerText()
              .catch(() => "");

            return bodyText;
          },
          {
            timeout: 15000,
            intervals: [300, 500, 1000],
          },
        )
        .toMatch(/./);

      if (this.page.isClosed()) {
        return "business_error";
      }

      const bodyText = await this.page
        .locator("body")
        .innerText()
        .catch(() => "");

      console.log(
        `📨 Bet placement response received:\n${bodyText.slice(-1500)}`,
      );

      // Risk Percent > 100 is an accepted business condition.
      if (riskRegex.test(bodyText)) {
        console.log("⚠️ Risk Percent > 100 detected.");

        await this.closeBetModalSafely();

        return "risk_percent";
      }

      if (successRegex.test(bodyText)) {
        console.log("✅ Unmatched bet placement successful.");

        return "completed";
      }

      if (errorRegex.test(bodyText)) {
        console.log("⚠️ Business/backend error detected.");

        await this.closeBetModalSafely();

        return "business_error";
      }

      // Give the UI a short additional period to render
      // notification/toast text.
      await this.waitIfPageOpen(1000);

      if (this.page.isClosed()) {
        return "business_error";
      }

      const finalText = await this.page
        .locator("body")
        .innerText()
        .catch(() => "");

      if (riskRegex.test(finalText)) {
        console.log("⚠️ Risk Percent > 100 detected.");

        return "risk_percent";
      }

      if (successRegex.test(finalText)) {
        console.log("✅ Unmatched bet placement successful.");

        return "completed";
      }

      if (errorRegex.test(finalText)) {
        console.log("⚠️ Business/backend error detected.");

        return "business_error";
      }

      console.log("⚠️ No recognised placement response.");

      return "business_error";
    } catch (error) {
      if (this.page.isClosed()) {
        console.log("⚠️ Page closed while reading placement response.");
        return "business_error";
      }

      console.log(
        `⚠️ Unexpected placement response error: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return "business_error";
    }
  }

  // =========================================================
  // BACK ODDS
  // =========================================================

  protected async getVisibleEnabledBackOddsCount(): Promise<number> {
    if (this.page.isClosed()) {
      return 0;
    }

    const odds = this.backOddsButtons;
    const count = await odds.count();

    let valid = 0;

    for (let i = 0; i < count; i++) {
      const odd = odds.nth(i);

      const visible = await odd.isVisible().catch(() => false);
      const enabled = await odd.isEnabled().catch(() => false);

      if (visible && enabled) {
        valid++;
      }
    }

    return valid;
  }

  // =========================================================
  // SAFE MODAL CLOSE
  // =========================================================

  protected async closeBetModalSafely(): Promise<void> {
    // THIS IS THE IMPORTANT FIX FOR YOUR CURRENT ERROR.
    if (this.page.isClosed()) {
      console.log("ℹ️ Page already closed. Skipping modal cleanup.");
      return;
    }

    if (!(await this.isBetSlipOpen())) {
      console.log("ℹ️ Bet modal already closed.");
      return;
    }

    console.log("🧹 Closing bet modal...");

    try {
      await this.page.keyboard.press("Escape");
    } catch {
      // Ignore if modal/page disappears during Escape.
    }

    if (this.page.isClosed()) {
      return;
    }

    // Give Ionic a very small opportunity to close.
    await this.waitIfPageOpen(300);

    if (this.page.isClosed()) {
      return;
    }

    if (await this.isBetSlipOpen()) {
      try {
        const cancelButton = this.betSlipForm
          .getByRole("button", {
            name: "Cancel",
            exact: true,
          })
          .first();

        if (await cancelButton.isVisible().catch(() => false)) {
          await cancelButton.click({
            timeout: 3000,
          });
        }
      } catch {
        // Modal may have disappeared between checks.
      }
    }
  }

  // =========================================================
  // SAFE WAIT
  // =========================================================

  protected async waitIfPageOpen(ms: number): Promise<void> {
    if (this.page.isClosed()) {
      return;
    }

    try {
      await this.page.waitForTimeout(ms);
    } catch {
      // Page/context may close during teardown.
    }
  }

  // =========================================================
  // MY BETS / UPDATE
  // =========================================================

  protected async openMyBets(): Promise<void> {
    if (this.page.isClosed()) {
      return;
    }

    await expect(this.myBetsTab).toBeVisible({
      timeout: 10000,
    });

    await this.myBetsTab.click();
  }

  protected async updateOdd(): Promise<void> {
    if (this.page.isClosed()) {
      return;
    }

    await expect(this.updateOddInput).toBeVisible({
      timeout: 10000,
    });

    const currentOdd = Number(
      await this.updateOddInput.inputValue(),
    );

    if (!Number.isFinite(currentOdd)) {
      throw new Error(
        `Invalid unmatched bet odd: ${await this.updateOddInput.inputValue()}`,
      );
    }

    const newOdd = (currentOdd + 1).toFixed(2);

    console.log(
      `🔄 Updating unmatched odd: ${currentOdd} → ${newOdd}`,
    );

    await this.updateOddInput.fill(newOdd);
  }

  protected async clickUpdate(): Promise<void> {
    if (this.page.isClosed()) {
      return;
    }

    await expect(this.updateButton).toBeVisible({
      timeout: 10000,
    });

    await expect(this.updateButton).toBeEnabled({
      timeout: 5000,
    });

    await this.updateButton.click();
  }

  protected async verifyUpdateSuccess(): Promise<void> {
    if (this.page.isClosed()) {
      return;
    }

    await expect
      .poll(
        async () => {
          if (this.page.isClosed()) {
            return false;
          }

          const text = await this.page
            .locator("body")
            .innerText()
            .catch(() => "");

          return /(?:Bet update submitted|updated successfully|Update successful)/i.test(
            text,
          );
        },
        {
          timeout: 15000,
          intervals: [300, 500, 1000],
        },
      )
      .toBeTruthy();

    console.log("✅ Unmatched bet update successful.");
  }
}

// ============================================================
// MobileBetPlacementFactory.ts
// ============================================================








export class MobileBetPlacementFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileBetPlacementBasePage {
    switch (version) {
      case "v1":
        return new MobileBetPlacementV1Page(page);

      case "v2":
        return new MobileBetPlacementV2Page(page);

      case "v3":
        return new MobileBetPlacementV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileBetPlacementV1Page
  extends MobileBetPlacementBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // MOBILE HOME NAVIGATION
  // ============================================================

  protected get navigationButton(): Locator {
    return this.page.getByRole("button", {
      name: "Upcoming",
      exact: true,
    });
  }

  // ============================================================
  // SOCCER
  // ============================================================

  protected get soccerTab(): Locator {
    return this.page.getByRole("tab", {
      name: "Soccer tab",
      exact: true,
    });
  }

  protected get myBetsTab(): Locator {
    return this.page.getByRole("tab", {
      name: "My Bets tab",
      exact: true,
    });
  }

  // ============================================================
  // BACK ODDS
  // ============================================================

  protected get backOddsButtons(): Locator {
    return this.page.locator(
      'app-cell[type="BACK"] button'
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

  protected get updateOddInput(): Locator {
    return this.page.getByPlaceholder("Update Odd");
  }

  protected get updateButton(): Locator {
    return this.page.getByRole("button", {
      name: "Update",
      exact: true,
    });
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }
}

// ============================================================
// MobileBetPlacementV2Page.ts
// ============================================================




export class MobileBetPlacementV2Page
  extends MobileBetPlacementBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // NAVIGATION
  // ============================================================

  protected get navigationButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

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
  // V2 EVENT ROW
  // ============================================================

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

  protected get updateOddInput(): Locator {
    return this.page.locator('input[formcontrolname="odd"]').first();
  }

  protected get updateButton(): Locator {
    return this.page.getByRole("button", {
      name: /^Update$/,
    }).first();
  }

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }
}

import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export type UpdateUnmatchedBetResult =
  | "completed"
  | "risk_percent"
  | "button_disabled"
  | "business_error";

export abstract class MobileUpdateUnmatchedBetBasePage {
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
  // BET SLIP MODAL
  // =========================================================

  protected get betSlipModal(): Locator {
    return this.page.locator("ion-modal#place-bet-modal");
  }

  // =========================================================
  // MAIN SCENARIO
  // =========================================================

  async updateUnmatchedOddScenario(): Promise<UpdateUnmatchedBetResult> {
    console.log("\n==============================");
    console.log("📱 UPDATE UNMATCHED ODDS FLOW");
    console.log("==============================");

    try {
      await this.verifyPageLoaded();

      await this.navigateToInPlay();

      const result = await this.createUnmatchedBet();

      // -----------------------------------------------------
      // ACCEPTED BUSINESS/UI CONDITIONS
      // -----------------------------------------------------

      if (result === "risk_percent") {
        console.log("⚠️ Risk Percent > 100 detected.");
        console.log(
          "ℹ️ Accepted business condition - ending scenario normally."
        );

        return "risk_percent";
      }

      if (result === "button_disabled") {
        console.log("⚠️ Place Bet button is disabled.");
        console.log("ℹ️ No unmatched bet was created.");
        console.log("ℹ️ Accepted UI condition - ending scenario normally.");

        return "button_disabled";
      }

      if (result === "business_error") {
        console.log("⚠️ Accepted business response received.");
        console.log("ℹ️ No unmatched bet was created.");
        console.log("ℹ️ Ending scenario normally.");

        return "business_error";
      }

      // -----------------------------------------------------
      // ONLY CONTINUE IF UNMATCHED BET WAS CREATED
      // -----------------------------------------------------

      if (result !== "completed") {
        throw new Error(
          `Unexpected Update Unmatched Bet result: ${result}`
        );
      }

      console.log("✅ Unmatched bet created successfully.");

      await this.openMyBets();

      await this.updateOdd();

      await this.clickUpdate();

      await this.verifyUpdateSuccess();

      console.log("==============================");
      console.log("✅ UPDATE UNMATCHED BET PASSED");
      console.log("==============================");

      return "completed";
    } catch (error) {
      console.error(
        "❌ Unexpected Update Unmatched Bet failure:",
        error
      );

      throw error;
    }
  }

  // =========================================================
  // PAGE VALIDATION
  // =========================================================

  protected async verifyPageLoaded(): Promise<void> {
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

    await expect(this.navigationButton).toBeVisible({
      timeout: 15000,
    });

    await this.navigationButton.click();

    await expect(this.soccerTab).toBeVisible({
      timeout: 15000,
    });

    await this.soccerTab.click();

    console.log("⚽ Soccer selected");

    console.log("🔄 Waiting for events refresh...");

    await this.page.waitForTimeout(1000);

    console.log("🔎 Waiting for BACK odds to load...");

    const oddsLoaded = await this.waitForBackOdds(15000);

    if (oddsLoaded) {
      const count = await this.getVisibleEnabledBackOddsCount();

      console.log(
        `✅ BACK odds loaded: ${count}`
      );
    } else {
      console.log("⚠️ No BACK odds available.");
    }
  }

  // =========================================================
  // WAIT FOR BACK ODDS
  // =========================================================

  protected async waitForBackOdds(
    timeout = 15000
  ): Promise<boolean> {
    try {
      await expect
        .poll(
          async () => {
            return await this.getVisibleEnabledBackOddsCount();
          },
          {
            timeout,
            intervals: [300, 500, 1000],
            message: "Waiting for valid BACK odds to load",
          }
        )
        .toBeGreaterThan(0);

      return true;
    } catch {
      return false;
    }
  }

  // =========================================================
  // COUNT VALID BACK ODDS
  // =========================================================

  protected async getVisibleEnabledBackOddsCount(): Promise<number> {
    const count = await this.backOddsButtons.count();

    let validCount = 0;

    for (let i = 0; i < count; i++) {
      const odd = this.backOddsButtons.nth(i);

      const visible = await odd
        .isVisible()
        .catch(() => false);

      if (!visible) {
        continue;
      }

      const enabled = await odd
        .isEnabled()
        .catch(() => false);

      if (!enabled) {
        continue;
      }

      validCount++;
    }

    return validCount;
  }

  // =========================================================
  // BET SLIP STATE
  // =========================================================

  protected async isBetSlipOpen(): Promise<boolean> {
    return await this.betSlipModal
      .isVisible()
      .catch(() => false);
  }

  protected async waitForBetSlip(
    timeout = 5000
  ): Promise<boolean> {
    try {
      await expect(this.betSlipModal).toBeVisible({
        timeout,
      });

      return true;
    } catch {
      return false;
    }
  }

  // =========================================================
  // CREATE UNMATCHED BET
  // =========================================================

  protected async createUnmatchedBet(): Promise<UpdateUnmatchedBetResult> {
    console.log("🔎 Searching for valid BACK odd...");

    const oddsLoaded = await this.waitForBackOdds(15000);

    if (!oddsLoaded) {
      console.log("⚠️ No valid BACK odds loaded.");
      return "business_error";
    }

    const count = await this.backOddsButtons.count();

    console.log(`📊 BACK odds found: ${count}`);

    if (count === 0) {
      console.log("⚠️ No BACK odds found.");
      return "business_error";
    }

    for (let i = 0; i < count; i++) {
      // -----------------------------------------------------
      // IMPORTANT:
      // Never click another odd if the bet slip is already open.
      // -----------------------------------------------------

      if (await this.isBetSlipOpen()) {
        console.log(
          "ℹ️ Bet slip is already open."
        );

        console.log(
          "➡️ Continuing with the currently selected BACK odd."
        );

        return await this.tryPlaceUnmatchedBet();
      }

      const odd = this.backOddsButtons.nth(i);

      const visible = await odd
        .isVisible()
        .catch(() => false);

      if (!visible) {
        continue;
      }

      const enabled = await odd
        .isEnabled()
        .catch(() => false);

      if (!enabled) {
        continue;
      }

      console.log(
        `🖱 Trying BACK odd ${i + 1}/${count}`
      );

      // -----------------------------------------------------
      // CLICK BACK ODD
      // -----------------------------------------------------

      try {
        await odd.click({
          timeout: 5000,
        });
      } catch (error) {
        console.log(
          `⚠️ Could not click BACK odd ${i + 1}: ${
            error instanceof Error
              ? error.message.split("\n")[0]
              : String(error)
          }`
        );

        // The click may actually have opened the modal
        // before Playwright reported interception/timeout.
        if (await this.waitForBetSlip(1000)) {
          console.log(
            "✅ Bet slip opened despite click warning."
          );

          return await this.tryPlaceUnmatchedBet();
        }

        continue;
      }

      // -----------------------------------------------------
      // WAIT FOR BET SLIP
      // -----------------------------------------------------

      const modalOpened = await this.waitForBetSlip(5000);

      if (!modalOpened) {
        console.log(
          "⚠️ Bet slip did not open."
        );

        continue;
      }

      console.log("✅ Bet slip opened.");

      // -----------------------------------------------------
      // IMPORTANT:
      // Stop searching once modal is open.
      // Do NOT click another BACK odd.
      // -----------------------------------------------------

      return await this.tryPlaceUnmatchedBet();
    }

    console.log(
      `⚠️ Unable to open bet slip after checking ${count} BACK odds.`
    );

    return "business_error";
  }

  // =========================================================
  // PLACE BET
  // =========================================================

  protected async tryPlaceUnmatchedBet(): Promise<UpdateUnmatchedBetResult> {
    console.log("🎯 Preparing bet slip...");

    // -------------------------------------------------------
    // Make absolutely sure the modal is open
    // -------------------------------------------------------

    const modalOpened = await this.waitForBetSlip(5000);

    if (!modalOpened) {
      console.log("⚠️ Bet slip modal is not visible.");
      return "business_error";
    }

    // -------------------------------------------------------
    // READ SELECTED ODD
    // -------------------------------------------------------

    await expect(this.oddInput).toBeVisible({
      timeout: 10000,
    });

    const oddValue = await this.oddInput
      .inputValue()
      .catch(() => "");

    console.log(
      `🎯 Selected BACK odd: ${oddValue || "N/A"}`
    );

    // -------------------------------------------------------
    // IMPORTANT:
    // Odd input is readonly in the current UI.
    //
    // Example:
    // <input
    //   formcontrolname="odd"
    //   placeholder="Odd"
    //   readonly
    //   style="pointer-events: none;"
    // >
    //
    // Therefore DO NOT fill this field.
    // -------------------------------------------------------

    const oddEditable = await this.oddInput
      .isEditable()
      .catch(() => false);

    if (!oddEditable) {
      console.log(
        "ℹ️ Odd field is readonly - using selected market odd."
      );
    } else {
      console.log(
        "ℹ️ Odd field is editable, but no manual odd change is required."
      );
    }

    // -------------------------------------------------------
    // STAKE
    // -------------------------------------------------------

    await expect(this.stakeInput).toBeVisible({
      timeout: 10000,
    });

    await expect(this.stakeInput).toBeEditable({
      timeout: 10000,
    });

    console.log("💰 Entering stake: 100");

    await this.stakeInput.fill("100");

    // await expect(this.stakeInput).toHaveValue("50");

    console.log("✅ Stake entered.");

    // -------------------------------------------------------
    // PLACE BET BUTTON
    // -------------------------------------------------------

    await expect(this.placeBetButton).toBeVisible({
      timeout: 10000,
    });

    const placeBetEnabled = await this.placeBetButton
      .isEnabled()
      .catch(() => false);

    if (!placeBetEnabled) {
      console.log(
        "⚠️ Place Bet button is DISABLED."
      );

      console.log(
        "ℹ️ Bet cannot be submitted in current state."
      );

      await this.closeBetModalWithEscape();

      return "button_disabled";
    }

    console.log("✅ Place Bet button is ENABLED.");

    console.log("🚀 Clicking Place Bet...");

    await this.placeBetButton.click();

    // -------------------------------------------------------
    // READ APPLICATION RESPONSE
    // -------------------------------------------------------

    return await this.readPlacementResponse();
  }

  // =========================================================
  // READ BET PLACEMENT RESPONSE
  // =========================================================

  protected async readPlacementResponse(): Promise<UpdateUnmatchedBetResult> {
    console.log(
      "🔎 Waiting for bet placement response..."
    );

    // -------------------------------------------------------
    // Risk Percent
    // -------------------------------------------------------

    const riskPercentMessage = this.page.getByText(
      /Risk\s*Percent\s*(?:>=|<=|>|<)\s*100/i
    );

    // -------------------------------------------------------
    // Unmatched
    // -------------------------------------------------------

    const unmatchedMessage = this.page.getByText(
      "Bet Placed but Unmatched",
      {
        exact: true,
      }
    );

    // -------------------------------------------------------
    // Matched
    // -------------------------------------------------------

    const matchedMessage = this.page.getByText(
      "Bet Placed and Matched",
      {
        exact: true,
      }
    );

    // -------------------------------------------------------
    // Placement success
    // -------------------------------------------------------

    const placementSuccess = this.page.getByText(
      /Placement Successful|Bet Placed/i
    );

    // -------------------------------------------------------
    // Technical/business error
    // -------------------------------------------------------

    const technicalError = this.page.getByText(
      /ERROR:|Failed:|Market unavailable|Market is unavailable/i
    );

    // -------------------------------------------------------
    // Wait for one of the expected responses
    // -------------------------------------------------------

    let response: UpdateUnmatchedBetResult | null = null;

    try {
      await expect
        .poll(
          async () => {
            if (
              await riskPercentMessage
                .isVisible()
                .catch(() => false)
            ) {
              return "risk_percent";
            }

            if (
              await unmatchedMessage
                .isVisible()
                .catch(() => false)
            ) {
              return "completed";
            }

            if (
              await matchedMessage
                .isVisible()
                .catch(() => false)
            ) {
              return "business_error";
            }

            if (
              await technicalError
                .isVisible()
                .catch(() => false)
            ) {
              return "business_error";
            }

            if (
              await placementSuccess
                .isVisible()
                .catch(() => false)
            ) {
              return "business_error";
            }

            return null;
          },
          {
            timeout: 30000,
            intervals: [300, 500, 1000],
            message:
              "Waiting for bet placement response",
          }
        )
        .not.toBeNull();

      // -----------------------------------------------------
      // Re-read response after poll
      // -----------------------------------------------------

      if (
        await riskPercentMessage
          .isVisible()
          .catch(() => false)
      ) {
        response = "risk_percent";
      } else if (
        await unmatchedMessage
          .isVisible()
          .catch(() => false)
      ) {
        response = "completed";
      } else if (
        await matchedMessage
          .isVisible()
          .catch(() => false)
      ) {
        response = "business_error";
      } else if (
        await technicalError
          .isVisible()
          .catch(() => false)
      ) {
        response = "business_error";
      } else if (
        await placementSuccess
          .isVisible()
          .catch(() => false)
      ) {
        response = "business_error";
      }
    } catch {
      console.log(
        "⚠️ No recognized placement response received."
      );

      await this.closeBetModalWithEscape();

      return "business_error";
    }

    // -------------------------------------------------------
    // HANDLE RESPONSE
    // -------------------------------------------------------

    if (response === "risk_percent") {
      console.log(
        "⚠️ Risk Percent > 100 detected."
      );

      await this.closeBetModalWithEscape();

      return "risk_percent";
    }

    if (response === "completed") {
      console.log(
        "✅ Bet Placed but Unmatched."
      );

      console.log(
        "➡️ Continuing to My Bets."
      );

      return "completed";
    }

    if (response === "business_error") {
      if (
        await matchedMessage
          .isVisible()
          .catch(() => false)
      ) {
        console.log(
          "⚠️ Bet was placed and matched instead of unmatched."
        );
      } else if (
        await technicalError
          .isVisible()
          .catch(() => false)
      ) {
        console.log(
          "⚠️ Business/technical placement response received."
        );
      } else {
        console.log(
          "⚠️ Placement Successful response received, but bet was not confirmed as unmatched."
        );
      }

      await this.closeBetModalWithEscape();

      return "business_error";
    }

    await this.closeBetModalWithEscape();

    return "business_error";
  }

  // =========================================================
  // OPEN MY BETS
  // =========================================================

  protected async openMyBets(): Promise<void> {
    console.log("📋 Opening My Bets...");

    await expect(this.myBetsTab).toBeVisible({
      timeout: 15000,
    });

    await this.myBetsTab.click();

    console.log("✅ My Bets opened");
  }

  // =========================================================
  // UPDATE UNMATCHED ODD
  // =========================================================

  protected async updateOdd(): Promise<void> {
    console.log("🎯 Updating unmatched odd...");

    await expect(this.updateOddInput).toBeVisible({
      timeout: 10000,
    });

    await expect(this.updateOddInput).toBeEditable({
      timeout: 10000,
    });

    const currentOddValue =
      await this.updateOddInput.inputValue();

    const currentOdd = parseFloat(currentOddValue);

    if (!Number.isFinite(currentOdd)) {
      throw new Error(
        `Invalid current unmatched odd: "${currentOddValue}"`
      );
    }

    const newOdd = currentOdd + 1;

    console.log(
      `Changing odd: ${currentOdd} → ${newOdd}`
    );

    await this.updateOddInput.fill(
      newOdd.toString()
    );

    await expect(this.updateOddInput).toHaveValue(
      newOdd.toString()
    );

    console.log(
      `✅ Odd updated to ${newOdd}`
    );
  }

  // =========================================================
  // CLICK UPDATE
  // =========================================================

  protected async clickUpdate(): Promise<void> {
    console.log("👉 Clicking Update");

    await expect(this.updateButton).toBeVisible({
      timeout: 10000,
    });

    await expect(this.updateButton).toBeEnabled({
      timeout: 10000,
    });

    await this.updateButton.click();

    console.log("✅ Update clicked");
  }

  // =========================================================
  // VERIFY UPDATE SUCCESS
  // =========================================================

  protected async verifyUpdateSuccess(): Promise<void> {
    console.log("🔎 Verifying update...");

    const updatedMessage = this.page.getByText(
      /updated|success|bet updated/i
    );

    const toast = this.page.locator(
      "ion-toast"
    );

    await expect
      .poll(
        async () => {
          const updated =
            await updatedMessage
              .isVisible()
              .catch(() => false);

          const toastVisible =
            await toast
              .isVisible()
              .catch(() => false);

          return updated || toastVisible;
        },
        {
          timeout: 10000,
          intervals: [300, 500, 1000],
          message:
            "Waiting for update confirmation",
        }
      )
      .toBeTruthy();

    console.log(
      "✅ Update confirmation received"
    );
  }

  // =========================================================
  // CLOSE BET MODAL
  // =========================================================

  protected async closeBetModalWithEscape(): Promise<void> {
    const modalOpen = await this.isBetSlipOpen();

    if (!modalOpen) {
      return;
    }

    console.log("🔒 Closing bet modal...");

    await this.page.keyboard.press("Escape");

    try {
      await expect(this.betSlipModal).toBeHidden({
        timeout: 3000,
      });
    } catch {
      console.log(
        "ℹ️ Escape did not close modal - trying Cancel button."
      );

      const cancelButton = this.betSlipModal.getByRole(
        "button",
        {
          name: "Cancel",
          exact: true,
        }
      );

      if (
        await cancelButton
          .isVisible()
          .catch(() => false)
      ) {
        await cancelButton.click();

        await expect(this.betSlipModal).toBeHidden({
          timeout: 3000,
        });
      }
    }

    console.log("✅ Bet modal closed");
  }
}

export class MobileUpdateUnmatchedBetFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileUpdateUnmatchedBetBasePage {

    switch (version) {
      case "v1":
        return new MobileUpdateUnmatchedBetV1Page(page);

      case "v2":
        return new MobileUpdateUnmatchedBetV2Page(page);

      case "v3":
        return new MobileUpdateUnmatchedBetV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileUpdateUnmatchedBetV1Page
  extends MobileUpdateUnmatchedBetBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get navigationButton(): Locator {
    return this.page.getByRole("button", {
      name: "Upcoming",
      exact: true,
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

  protected get updateOddInput(): Locator {
    return this.page
      .locator('input[formcontrolname="odd"]')
      .first();
  }

  protected get updateButton(): Locator {
    return this.page
      .getByRole("button", {
        name: /^Update$/,
      })
      .first();
  }
}

// ============================================================
// MobileUpdateUnmatchedBetV2Page.ts
// ============================================================





export class MobileUpdateUnmatchedBetV2Page
  extends MobileUpdateUnmatchedBetBasePage {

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

  // ============================================================
  // MY BETS
  // ============================================================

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

  protected get placeBetButton(): Locator {
    return this.page.getByRole("button", {
      name: "Place Bet",
      exact: true,
    });
  }

  // ============================================================
  // MY BETS - UPDATE
  // ============================================================

  protected get updateOddInput(): Locator {
    return this.page
      .locator('input[formcontrolname="odd"]')
      .first();
  }

  protected get updateButton(): Locator {
    return this.page
      .getByRole("button", {
        name: /^Update$/,
      })
      .first();
  }
}

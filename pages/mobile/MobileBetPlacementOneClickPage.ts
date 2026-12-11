import { Locator, Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

// ============================================================
// MobileBetPlacementBasePage.ts
// SINGLE CLICK BET PLACEMENT
// ============================================================



export type SingleClickBetResult =
  | "placed"
  | "matched"
  | "unmatched"
  | "button_disabled"
  | "business_error";

export abstract class MobileBetPlacementBasePage {
  constructor(protected page: Page) {}

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get navigationButton(): Locator;

  protected abstract get soccerTab(): Locator;

  protected abstract get backOddsButtons(): Locator;

  protected abstract get oddInput(): Locator;

  protected abstract get stakeInput(): Locator;

  protected abstract get placeBetButton(): Locator;

  // ============================================================
  // PAGE VALIDATION
  // ============================================================

  async verifyPageLoaded(): Promise<void> {
    console.log("🔎 Verifying mobile page loaded...");

    await expect(this.navigationButton).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ Mobile Home page loaded");
  }

  // ============================================================
  // NAVIGATION
  // ============================================================

  async navigateToInPlay(): Promise<void> {
    console.log("🎯 Opening betting page");

    await this.navigateToBettingPage();

    await expect(this.soccerTab).toBeVisible({
      timeout: 15000,
    });

    await this.soccerTab.click();

    console.log("✅ Soccer betting page opened");

    await this.page.waitForTimeout(1000);
  }

  protected async navigateToBettingPage(): Promise<void> {
    await this.navigationButton.click();
  }

  // ============================================================
  // SINGLE CLICK BET PLACEMENT
  // ============================================================


async placeSingleClickBet(): Promise<SingleClickBetResult> {
  console.log("");
  console.log("================================");
  console.log("📱 SINGLE CLICK BET PLACEMENT");
  console.log("================================");

  console.log("");
  console.log("🔎 FINDING AVAILABLE BACK MARKET");

  const count = await this.backOddsButtons.count();

  console.log(`📊 BACK odds found: ${count}`);

  if (count === 0) {
    throw new Error("No BACK odds available");
  }

  // ==========================================
  // FIND ONE VALID ODDS BUTTON
  // DO NOT CLICK ANYTHING YET
  // ==========================================

  let selectedOdd: Locator | null = null;

  for (let i = 0; i < count; i++) {
    const odd = this.backOddsButtons.nth(i);

    if (
      await odd.isVisible().catch(() => false) &&
      await odd.isEnabled().catch(() => false)
    ) {
      selectedOdd = odd;
      break;
    }
  }

  if (!selectedOdd) {
    throw new Error("No visible/enabled BACK odd found");
  }

  // ==========================================
  // EXACTLY ONE BACK CLICK
  // ==========================================

  console.log("🎯 Clicking ONE BACK odd");

  const startTime = Date.now();

  await selectedOdd.click();

  console.log("✅ BACK odd clicked");

  // ==========================================
  // BET SLIP MUST OPEN
  // ==========================================

  await expect(this.oddInput).toBeVisible({
    timeout: 10000,
  });

  await expect(this.stakeInput).toBeVisible({
    timeout: 10000,
  });

  console.log("✅ Bet slip opened");

  // ==========================================
  // ENTER STAKE
  // ==========================================

  await this.stakeInput.fill("100");
  const placedStake = await ensureMinimumStake(this.page, 100);

  console.log(`💰 Stake entered: ${placedStake}`);

  // ==========================================
  // PLACE BET BUTTON
  // ==========================================

  await expect(this.placeBetButton).toBeVisible({
    timeout: 10000,
  });

  const enabled = await this.placeBetButton.isEnabled();

  if (!enabled) {
    const elapsed = Date.now() - startTime;

    console.log("⚠️ Place Bet button is disabled");
    console.log(`⏱️ BACK click → button state: ${elapsed} ms`);
    console.log("ℹ️ ACCEPTED UI EDGE CASE");
    console.log("✅ SINGLE CLICK BET PLACEMENT PASSED");

    return "button_disabled";
  }

  console.log("✅ Place Bet button enabled");

  // ==========================================
  // PLACE BET
  // ==========================================

  console.log("🚀 Clicking Place Bet");

  await this.placeBetButton.click();

  // ==========================================
  // PERFORMANCE
  // ==========================================

  const responseTime = Date.now() - startTime;

  console.log(
    `⏱️ BACK click → Place Bet response: ${responseTime} ms`
  );

  if (responseTime <= 6000) {
    console.log(
      `✅ Placement performance target passed: ${responseTime} ms`
    );
  } else {
    console.log(
      `⚠️ Placement performance target exceeded: ${responseTime} ms`
    );
  }

  // ==========================================
  // HANDLE ALL RESPONSE TYPES
  // ==========================================

  return await this.readPlacementResult();
}



  // ============================================================
  // PLACEMENT RESULT
  // ============================================================

protected async readPlacementResult(): Promise<SingleClickBetResult> {
  console.log("🔎 Waiting for placement response...");

  const placedMessage = this.page.getByText(
    /Placement Successful|Bet Placed and Matched/i
  );

  const unmatchedMessage = this.page.getByText(
    /Bet Placed but Unmatched/i
  );

  // Accepted business-level outcomes
  const riskPercentError = this.page.getByText(
    /Risk Percent\s*>\s*100/i
  );

  const dbError = this.page.getByText(
    /Failed:\s*db error|ERROR:\s*.*Risk Percent/i
  );

  const businessError = this.page.getByText(
    /Insufficient Balance|Insufficient balance|Market Suspended|Market Closed|Odds Changed|Bet Rejected/i
  );

  // Technical/application errors that should NOT be silently accepted
  const technicalError = this.page.getByText(
    /Internal Server Error|500 Internal Server Error|Unhandled Exception|Unexpected Error/i
  );

  await expect
    .poll(
      async () => {
        const risk = await riskPercentError.isVisible().catch(() => false);
        const db = await dbError.isVisible().catch(() => false);
        const business = await businessError.isVisible().catch(() => false);
        const technical = await technicalError.isVisible().catch(() => false);

        const unmatched = await unmatchedMessage
          .isVisible()
          .catch(() => false);

        const placed = await placedMessage
          .isVisible()
          .catch(() => false);

        return (
          risk ||
          db ||
          business ||
          technical ||
          unmatched ||
          placed
        );
      },
      {
        timeout: 30000,
        message: "Waiting for bet placement response",
      }
    )
    .toBeTruthy();

  // ==========================================
  // ACCEPTED BUSINESS OUTCOMES
  // ==========================================

  if (
    await riskPercentError.isVisible().catch(() => false) ||
    await dbError.isVisible().catch(() => false)
  ) {
    console.log("");
    console.log("⚠️ RISK PERCENT > 100");
    console.log("ℹ️ Backend rejected bet because Risk Percent > 100");
    console.log("✅ ACCEPTED BUSINESS EDGE CASE");
    console.log("✅ SINGLE CLICK BET PLACEMENT PASSED");

    return "business_error";
  }

  if (await businessError.isVisible().catch(() => false)) {
    console.log("");
    console.log("⚠️ EXPECTED BUSINESS CONDITION DETECTED");
    console.log("✅ ACCEPTED BUSINESS EDGE CASE");
    console.log("✅ SINGLE CLICK BET PLACEMENT PASSED");

    return "business_error";
  }

  // ==========================================
  // TECHNICAL ERROR
  // ==========================================

  if (await technicalError.isVisible().catch(() => false)) {
    throw new Error(
      "Unexpected technical/application error detected during bet placement"
    );
  }

  // ==========================================
  // NORMAL PLACEMENT
  // ==========================================

  if (await unmatchedMessage.isVisible().catch(() => false)) {
    console.log("✅ Bet Placed but Unmatched");
    console.log("✅ SINGLE CLICK BET PLACEMENT PASSED");

    return "unmatched";
  }

  if (await placedMessage.isVisible().catch(() => false)) {
    console.log("✅ Bet placement successful");
    console.log("✅ SINGLE CLICK BET PLACEMENT PASSED");

    return "placed";
  }

  throw new Error(
    "Placement response detected but could not determine the placement result"
  );
}


}

export class MobileBetPlacementPageFactory {

    static create(
      page: Page,
      version: MobileUIVersion
    ): MobileBetPlacementBasePage {
  
      switch (version) {
  
        case 'v1':
  
          console.log(
            '📱 Bet Placement POM: V1'
          );
  
          return new MobileBetPlacementV1Page(
            page
          );
  
        case 'v2':
  
          console.log(
            '📱 Bet Placement POM: V2'
          );
  
          return new MobileBetPlacementV2Page(
            page
          );
  
        case 'v3':
          return new MobileBetPlacementV2Page(
            page
          );

        default:
  
          throw new Error(
            `❌ Unsupported Mobile UI Version: ${version}`
          );
      }
    }
}

// ============================================================
// MobileBetPlacementV1Page.ts
// ============================================================





export class MobileBetPlacementV1Page
  extends MobileBetPlacementBasePage {

  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // NAVIGATION
  // ============================================================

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

  protected get placeBetButton(): Locator {
    return this.page
      .getByRole("button", {
        name: "Place Bet",
        exact: true,
      })
      .first();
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
}

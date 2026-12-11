import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from "@playwright/test";

export abstract class BetSlipKeepCancelBasePage {
  protected page: Page;

  // 🔹 Event + Odds
  protected eventRows: Locator;
  protected backOdds: string = 'td.odd-cell[side="back"] .value-price';
  protected eventName: string = ".e-name";

  // 🔹 BetSlip Popup
  protected betslip: Locator;
  protected oddsInput: Locator;
  protected stakeInput: Locator;
  protected placeBetBtn: Locator;

  // 🔹 Unmatched Section
  protected unmatchedSection: Locator;
  protected unmatchedRows: Locator;
  protected cancelSingleBtn: string = '[data-testid="cancel"]'; // adjust
  protected cancelAllBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    this.eventRows = page.locator("tbody tr");
    this.betslip = this.page.locator(".open-bets-wrapper");

    this.oddsInput = this.betslip.locator('input[formcontrolname="price"]');

    this.stakeInput = this.betslip.locator('input[formcontrolname="stake"]');

    this.placeBetBtn = this.betslip.getByRole("button", {
      name: "Place Bet",
    });

    this.unmatchedSection = page.locator("text=Unmatched");
    this.unmatchedRows = page.locator('[data-testid="unmatched-bet"]'); // adjust
    this.cancelAllBtn = page.locator('[data-testid="cancel-all"]'); // adjust
  }

  protected handlesV2SetupValidation(): boolean {
    return false;
  }

  protected async getPlacementValidationText(): Promise<string> {
    const messages = await this.page
      .locator(
        'form#placementForm:visible .compact-validation-bar:visible, ' +
          'form#placementForm:visible .invalid-odd:visible',
      )
      .allTextContents()
      .catch(() => [] as string[]);

    return messages.join(' ').replace(/\s+/g, ' ').trim();
  }

  async verfypageLoaded() {
    await expect(
      this.page.locator("app-header-navigation")
        .getByRole("link", { name: "In-Play", exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }
  async clickInplay() {
    await this.page.locator("app-header-navigation")
      .getByRole("link", { name: "In-Play", exact: true }).click();
  }

  async placeUnmatchedBet(): Promise<boolean> {
    const events = this.page.locator("a.event");

    await events.first().waitFor({ state: "visible", timeout: 15000 });

    const eventCount = await events.count();

    console.log(`Found ${eventCount} events`);

    for (let e = 0; e < eventCount; e++) {
      console.log(`Opening event ${e + 1}`);

      // await events.nth(e).click();
      try {

    await events.nth(e).click({
        timeout: 5000
    });

} catch {

    console.log(`Cannot open event ${e + 1}`);
    continue;

}

      // await this.page.waitForLoadState("networkidle");
  
await expect(
    this.page.locator("mat-expansion-panel").first()
).toBeVisible({
    timeout: 10000
});
     
     const markets = this.page.locator(
    "mat-expansion-panel:visible"
);


const marketCount = await markets.count();

for (let m = 0; m < marketCount; m++) {

    const market = markets.nth(m);

    await market.click();

    await this.page.waitForTimeout(500);

    const odd = market
        .locator(this.backOdds)
        .filter({
            hasText: /^[0-9.]+$/
        })
        .first();

    if (!(await odd.isVisible().catch(() => false))) {
        console.log(`No back odd in market ${m + 1}`);
        continue;
    }

    console.log(`Clicking odd in market ${m + 1}`);

    await odd.click();

    await expect(this.oddsInput).toBeVisible({
        timeout: 5000
    });

    const current = Number(await this.oddsInput.inputValue());

    await this.oddsInput.fill(
        (current + current * 0.5).toFixed(2)
    );

    await this.stakeInput.fill("100");

    if (!(await this.placeBetBtn.isEnabled().catch(() => false))) {
      const validation = await this.getPlacementValidationText();
      console.log(
        'ℹ️ Place Bet remained disabled; skipping selection.' +
          (validation ? ` ${validation}` : ''),
      );
      continue;
    }

    try {
      await this.placeBetBtn.click({ timeout: 10000 });
    } catch {
      console.log('ℹ️ Place Bet became unavailable before click.');
      continue;
    }

    await expect(
        this.betslip.getByText("Unmatched Bets")
    ).toBeVisible({
        timeout: 15000
    });

    console.log("✅ Unmatched bet created");

    return true;
}

      await this.clickInplay();
    }

    return false;
  }

  async verifyUnmatchedBets(): Promise<boolean> {
    // Wait for betslip
    await expect(this.betslip).toBeVisible({
      timeout: 15000,
    });

    // Give Angular time to populate the betslip
    await this.page.waitForTimeout(2000);

    const unmatchedHeader = this.page
      .locator("mat-panel-title")
      .filter({ hasText: "Unmatched Bets" })
      .first();

    if (await unmatchedHeader.isVisible().catch(() => false)) {
      console.log("✅ Existing unmatched bets found.");
      return true;
    }

    console.log("ℹ️ No unmatched bets found.");
    return false;
  }

  // =============================
  // ❌ Cancel All
  // =============================
 

  async keepBets() {
    const keepRadio = this.betslip.locator(
        'input[value="PERSIST"]'
    );

    const cancelRadio = this.betslip.locator(
        'input[value="LAPSE"]'
    );

    const updateBtn = this.betslip.getByRole("button", {
        name: "Update"
    });

    await expect(updateBtn).toBeVisible();

    // Try Keep
    await keepRadio.check();

    // If Update is still disabled, switch to Cancel
    if (await updateBtn.isDisabled()) {
        console.log("Keep did not enable Update. Trying Cancel...");

        await cancelRadio.check();
    }

    try {
      await expect(updateBtn).toBeEnabled({
        timeout: 5000,
      });
    } catch {
      console.log('ℹ️ Update button remained disabled; handled.');
      return false;
    }

    try {
      await updateBtn.click({ timeout: 10000 });
      await expect(
        this.page.getByText(/Bet update submitted/i),
      ).toBeVisible({ timeout: 15000 });
      return true;
    } catch {
      console.log('ℹ️ Bet update was not submitted; handled.');
      return false;
    }
  }
}

export class BetSlipKeepCancelV1Page extends BetSlipKeepCancelBasePage {}

export class BetSlipKeepCancelV2Page extends BetSlipKeepCancelBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);
    this.betslip = page.locator("mat-drawer.bet-slip-wrapper");
    this.oddsInput = this.betslip.locator('input[formcontrolname="price"]');
    this.stakeInput = this.betslip.locator('input[formcontrolname="stake"]');
    this.placeBetBtn = page.getByRole("button", {
      name: "Submit",
      exact: true,
    });
  }

  override async verifyUnmatchedBets(): Promise<boolean> {
    if (!(await this.betslip.isVisible().catch(() => false))) {
      return false;
    }

    return super.verifyUnmatchedBets();
  }

  override async placeUnmatchedBet(): Promise<boolean> {
    const events = this.page.locator("a.event");
    await expect(events.first()).toBeVisible({ timeout: 15000 });
    const eventCount = await events.count();

    for (let eventIndex = 0; eventIndex < eventCount; eventIndex++) {
      await events.nth(eventIndex).click();
      await expect(this.page.locator("a.value-cell").first()).toBeVisible({
        timeout: 10000,
      });

      const markets = this.page.locator("mat-expansion-panel:visible");
      const marketCount = await markets.count();
      for (let marketIndex = 0; marketIndex < marketCount; marketIndex++) {
        const market = this.page
          .locator("mat-expansion-panel:visible")
          .nth(marketIndex);
        if (!(await market.isVisible().catch(() => false))) {
          continue;
        }

        const odds = market
          .locator("a.value-cell.bg-back")
          .filter({
            has: this.page.locator(".value-price:not(:has-text('-'))"),
          });
        if (!(await odds.count())) {
          continue;
        }

        await odds.first().click();
        const priceInput = this.betslip
          .locator('input[formcontrolname="price"]')
          .last();
        const stakeInput = this.betslip
          .locator('input[formcontrolname="stake"]')
          .last();
        if (
          !(await priceInput.isVisible().catch(() => false)) ||
          !(await stakeInput.isVisible().catch(() => false))
        ) {
          console.log(
            'ℹ️ Bet slip did not expose editable unmatched-bet fields; trying next market.',
          );
          await this.page.waitForTimeout(300);
          continue;
        }
        if (!(await priceInput.isEnabled()) || !(await stakeInput.isEnabled())) {
          continue;
        }

        const price = Number(await priceInput.inputValue());
        if (!Number.isFinite(price) || price <= 1) {
          continue;
        }
        await priceInput.fill((price * 1.5).toFixed(2));
        await stakeInput.fill("100");

        if (!(await this.placeBetBtn.isEnabled().catch(() => false))) {
          const validation =
            await this.getPlacementValidationText();
          console.log(
            'ℹ️ V2 Submit remained disabled; skipping selection.' +
              (validation ? ` ${validation}` : ''),
          );
          continue;
        }

        try {
          await this.placeBetBtn.click({ timeout: 10000 });
        } catch {
          console.log('ℹ️ V2 Submit became unavailable before click.');
          continue;
        }
        await expect(
          this.betslip.getByText("Unmatched Bets", { exact: false }),
        ).toBeVisible({ timeout: 15000 });
        return true;
      }

      await this.clickInplay();
      await expect(events.first()).toBeVisible({ timeout: 15000 });
    }

    return false;
  }
}

export function createBetSlipKeepCancelPage(
  page: Page,
  version: DesktopUIVersion,
): BetSlipKeepCancelBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetSlipKeepCancelV1Page,
    BetSlipKeepCancelV2Page,
  );
}

export class BetSlipKeepCancelPage extends BetSlipKeepCancelV1Page {}

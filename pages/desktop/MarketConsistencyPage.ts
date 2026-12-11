import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from "@playwright/test";

export abstract class MarketConsistencyBasePage {
  protected page: Page;

  protected inplayLink: Locator;
  protected eventLinks: Locator;

  constructor(page: Page) {
    this.page = page;

    this.inplayLink = page.getByRole("link", {
      name: "In-Play",
      exact: true,
    });

    this.eventLinks = page.locator("a").filter({
      hasText: / v /i,
    });
  }

  // =============================
  // Navigate to In-Play
  // =============================
  async goToInplay() {
    await expect(this.inplayLink).toBeVisible();
    await this.inplayLink.click();
  }

  // =============================
  // Open First Event
  // =============================
  async openFirstEvent() {
    const firstEvent = this.eventLinks.first();

    await expect(firstEvent).toBeVisible({
      timeout: 15000,
    });

    await firstEvent.click();

    // Wait for event page
    await expect(
      this.page.locator(".event-title b")
    ).toBeVisible({
      timeout: 15000,
    });
  }

  // =============================
  // Capture Event / Market / Team
  // =============================
  async captureEventSelection() {
    const eventName =
      (
        await this.page
          .locator(".event-title b")
          .textContent()
      )?.trim() ?? "";

    const marketName =
      (
        await this.page
          .locator(".market-title span")
          .first()
          .textContent()
      )?.trim() ?? "";

    const teamName =
      (
        await this.page
          .locator(".runner .name span")
          .first()
          .textContent()
      )?.trim() ?? "";

    console.log(`🎯 Event Name: ${eventName}`);
    console.log(`📊 Market Name: ${marketName}`);
    console.log(`🏆 Team Name: ${teamName}`);

    return {
      eventName,
      marketName,
      teamName,
    };
  }

  // =============================
  // Select First Odds
  // =============================
  async selectFirstOdds() {
    const firstOdds = this.page
      .locator(".value-cell.bg-back")
      .first();

    await expect(firstOdds).toBeVisible({
      timeout: 15000,
    });

    await firstOdds.click();

    console.log("✅ First odds selected");
  }

  // =============================
  // Verify Bet Slip
  // =============================
  async verifyBetSlip(data: {
  eventName: string;
  marketName: string;
  teamName: string;
}) {
  const betSlip = this.page.locator("mat-drawer.bet-slip-wrapper");

  // Ensure bet slip is open
  await expect(betSlip).toBeVisible({ timeout: 15000 });

  // Scope everything inside bet slip ONLY
  const slip = betSlip.locator("app-open-bets");

  const runner = slip.locator(".runner .name");
  await expect(runner.first()).toContainText(data.teamName);
  await expect(this.page.locator(".event-title b")).toContainText(
    data.eventName,
  );
  await expect(this.page.locator(".market-title span").first()).toContainText(
    data.marketName,
  );

  console.log("✅ Event and market context retained on the event page");
  console.log("✅ Team Name matched in Bet Slip (scoped)");
}
}

export class MarketConsistencyV1Page extends MarketConsistencyBasePage {}

export class MarketConsistencyV2Page extends MarketConsistencyBasePage {
  constructor(page: Page) {
    super(page);
    this.eventLinks = page.locator("a.event");
  }

  override async openFirstEvent(): Promise<void> {
    const firstEvent = this.eventLinks.first();
    await expect(firstEvent).toBeVisible({ timeout: 15000 });
    await firstEvent.click();
    await expect(this.page.locator(".event-title b")).toBeVisible({
      timeout: 15000,
    });
  }

  override async verifyBetSlip(data: {
    eventName: string;
    marketName: string;
    teamName: string;
  }): Promise<void> {
    const betSlip = this.page.locator("mat-drawer.bet-slip-wrapper");
    const selectionRow = betSlip
      .getByRole("row")
      .filter({ hasText: "Submit" });

    await expect(betSlip).toBeVisible({ timeout: 15000 });
    await expect(selectionRow).toContainText(data.teamName);
    await expect(this.page.locator(".event-title b")).toContainText(
      data.eventName,
    );
    await expect(this.page.locator(".market-title span").first()).toContainText(
      data.marketName,
    );
  }
}

export function createMarketConsistencyPage(
  page: Page,
  version: DesktopUIVersion,
): MarketConsistencyBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MarketConsistencyV1Page,
    MarketConsistencyV2Page,
  );
}

export class MarketConsistencyPage extends MarketConsistencyV1Page {}

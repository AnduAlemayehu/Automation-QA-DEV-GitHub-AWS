import { Page, Locator, expect } from "@playwright/test";
import type { MobileUIVersion } from "../version/MobileVersionDetector";

export abstract class MobileAutoSuspendMarketBasePage {
  constructor(protected readonly page: Page) {}

  private selectedEvent = "";
  private selectedStatus = "";

  private get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  private getSportTab(sport: string): Locator {
    return this.page.getByRole("tab", {
      name: new RegExp(sport, "i"),
    });
  }

  private get noEventsText(): Locator {
    return this.page
      .getByText("No events Found")
      .first();
  }

  private get eventRows(): Locator {
    return this.page.locator("app-game-row");
  }

  private getEventStatus(row: Locator): Locator {
    return row
      .locator("p")
      .filter({
        hasText: /Closed|Suspended/i,
      });
  }

  private getEventTeams(row: Locator): Locator {
    return row.locator("ion-text");
  }

  private get eventDetailPage(): Locator {
    return this.page.locator("app-event-detail");
  }

  private get suspendedMarketText(): Locator {
    return this.page.getByText(/Suspended/i);
  }

  private get closedMarketText(): Locator {
    return this.page.getByText(/Market is closed/i);
  }

  private get noMarketsText(): Locator {
    return this.page.getByText(/No markets found/i);
  }

  // =========================================================
  // PAGE VALIDATION
  // =========================================================

  async verifyPageLoaded(): Promise<void> {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    console.log("✅ Mobile Home page loaded");
  }

  // =========================================================
  // OPEN IN PLAY
  // =========================================================

  async openInPlay(): Promise<void> {
    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    await this.inPlayButton.click();

    console.log("▶️ In Play opened");

    // Give Angular/Ionic time to render the sports/events.
    await this.page.waitForTimeout(1000);
  }

  // =========================================================
  // FIND SUSPENDED / CLOSED EVENT
  // =========================================================

  async findSuspendedOrClosedEvent(): Promise<boolean> {
    const sports = [
      "SOCCER",
      "TENNIS",
      "CRICKET",
      "HORSE",
      "GREYHOUND",
    ];

    for (const sport of sports) {
      console.log(`\n🏆 Checking ${sport}`);

      const tab = this.getSportTab(sport);

      const tabVisible = await tab
        .isVisible()
        .catch(() => false);

      if (!tabVisible) {
        console.log(`⚠️ ${sport} tab not available`);
        continue;
      }

      await tab.click();

      console.log(`🖱️ ${sport} tab clicked`);

      // Wait for this sport's events to refresh.
      await this.waitForSportEvents();

      // -----------------------------------------------------
      // EMPTY SPORT
      // -----------------------------------------------------

      const noEvents = await this.isAnyVisible(
        this.noEventsText
      );

      if (noEvents) {
        console.log(`⚠️ ${sport}: No events`);
        continue;
      }

      // -----------------------------------------------------
      // EVENT ROWS
      // -----------------------------------------------------

      const rows = this.eventRows;
      const totalRows = await rows.count();

      console.log(`📊 ${totalRows} events`);

      if (totalRows === 0) {
        console.log(
          `⚠️ ${sport}: No event rows found`
        );

        continue;
      }

      // -----------------------------------------------------
      // SEARCH EVENTS
      // -----------------------------------------------------

      for (let i = 0; i < totalRows; i++) {
        const row = rows.nth(i);

        const rowVisible = await row
          .isVisible()
          .catch(() => false);

        if (!rowVisible) {
          continue;
        }

        const statusLocator =
          this.getEventStatus(row);

        const status = await this.getVisibleText(
          statusLocator
        );

        if (!status) {
          continue;
        }

        // ---------------------------------------------------
        // Only select Suspended / Closed events
        // ---------------------------------------------------

        const normalizedStatus =
          status.trim().toLowerCase();

        const isSuspended =
          normalizedStatus.includes("suspend");

        const isClosed =
          normalizedStatus.includes("closed");

        if (!isSuspended && !isClosed) {
          continue;
        }

        this.selectedStatus = status.trim();

        // ---------------------------------------------------
        // Extract teams
        // ---------------------------------------------------

        const teams = this.getEventTeams(row);

        const teamCount = await teams.count();

        let team1 = "";
        let team2 = "";

        if (teamCount > 0) {
          team1 =
            (
              await teams
                .nth(0)
                .textContent()
                .catch(() => "")
            )?.trim() || "";
        }

        if (teamCount > 1) {
          team2 =
            (
              await teams
                .nth(1)
                .textContent()
                .catch(() => "")
            )?.trim() || "";
        }

        this.selectedEvent =
          team1 && team2
            ? `${team1} vs ${team2}`
            : await this.getRowText(row);

        console.log(
          `✔ Event  : ${this.selectedEvent}`
        );

        console.log(
          `✔ Status : ${this.selectedStatus}`
        );

        // ---------------------------------------------------
        // Open event
        // ---------------------------------------------------

        await row.scrollIntoViewIfNeeded();

        await row.click();

        // ---------------------------------------------------
        // Wait for event detail page
        // ---------------------------------------------------

        await expect(this.eventDetailPage).toBeVisible({
          timeout: 15000,
        });

        console.log("✔ Event page opened");

        // Give market components a chance to render.
        await this.waitForEventDetailToRender();

        return true;
      }
    }

    return false;
  }

  // =========================================================
  // WAIT FOR SPORT EVENTS
  // =========================================================

  private async waitForSportEvents(): Promise<void> {
    try {
      await expect
        .poll(
          async () => {
            const rowsCount =
              await this.eventRows.count();

            const noEventsVisible =
              await this.isAnyVisible(
                this.noEventsText
              );

            return rowsCount > 0 || noEventsVisible;
          },
          {
            timeout: 10000,
            intervals: [300, 500, 1000],
            message:
              "Waiting for sport events to refresh",
          }
        )
        .toBeTruthy();
    } catch {
      // Do not fail here.
      // The caller will inspect eventRows and noEventsText.
      console.log(
        "⚠️ Sport events did not appear within 10 seconds"
      );
    }
  }

  // =========================================================
  // WAIT FOR EVENT DETAIL
  // =========================================================

  private async waitForEventDetailToRender(): Promise<void> {
    console.log(
      "🔄 Waiting for event detail markets to render..."
    );

    await this.page.waitForTimeout(1000);

    try {
      await expect
        .poll(
          async () => {
            const suspended =
              await this.getVisibleStatusCount(
                this.suspendedMarketText
              );

            const closed =
              await this.getVisibleStatusCount(
                this.closedMarketText
              );

            const noMarkets =
              await this.getVisibleStatusCount(
                this.noMarketsText
              );

            return (
              suspended +
                closed +
                noMarkets >
              0
            );
          },
          {
            timeout: 10000,
            intervals: [300, 500, 1000],
            message:
              "Waiting for event market status to render",
          }
        )
        .toBeTruthy();
    } catch {
      console.log(
        "ℹ️ Explicit market status text not detected yet."
      );

      // Do not fail here.
      // validateMarketStatus() performs the final check.
    }
  }

  // =========================================================
  // VALIDATE MARKET STATUS
  // =========================================================

  async validateMarketStatus(): Promise<void> {
    console.log("\n==========================");
    console.log(`Event  : ${this.selectedEvent}`);
    console.log(`Status : ${this.selectedStatus}`);
    console.log("==========================");

    // -------------------------------------------------------
    // First check immediately.
    // -------------------------------------------------------

    const initialStatus =
      await this.readMarketStatus();

    if (initialStatus.valid) {
      console.log(
        `✅ Market status detected: ${initialStatus.status}`
      );

      return;
    }

    // -------------------------------------------------------
    // Wait/poll for Angular market rendering.
    // -------------------------------------------------------

    await expect
      .poll(
        async () => {
          const result =
            await this.readMarketStatus();

          console.log(
            `Suspended=${result.suspended} ` +
              `Closed=${result.closed} ` +
              `NoMarkets=${result.noMarkets}`
          );

          return result.valid;
        },
        {
          timeout: 30000,
          intervals: [500, 1000, 1500],
          message:
            "Waiting for suspended/closed/no-market status",
        }
      )
      .toBeTruthy();

    console.log("✅ Market status validated");
  }

  // =========================================================
  // READ MARKET STATUS
  // =========================================================

  private async readMarketStatus(): Promise<{
    suspended: boolean;
    closed: boolean;
    noMarkets: boolean;
    valid: boolean;
    status: string;
  }> {
    const suspended =
      (await this.getVisibleStatusCount(
        this.suspendedMarketText
      )) > 0;

    const closed =
      (await this.getVisibleStatusCount(
        this.closedMarketText
      )) > 0;

    const noMarkets =
      (await this.getVisibleStatusCount(
        this.noMarketsText
      )) > 0;

    // -------------------------------------------------------
    // Fallback check
    //
    // Sometimes Angular renders the text in a different
    // element than the version-specific locator.
    // -------------------------------------------------------

    let fallbackSuspended = false;
    let fallbackClosed = false;
    let fallbackNoMarkets = false;

    if (!suspended && !closed && !noMarkets) {
      const bodyText =
        await this.page
          .locator("body")
          .innerText()
          .catch(() => "");

      const normalized =
        bodyText.toLowerCase();

      fallbackSuspended =
        /\bsuspended\b/i.test(normalized);

      fallbackClosed =
        /\bclosed\b/i.test(normalized);

      fallbackNoMarkets =
        /no\s+markets?|markets?\s+not\s+available|no\s+market\s+available/i.test(
          normalized
        );
    }

    const finalSuspended =
      suspended || fallbackSuspended;

    const finalClosed =
      closed || fallbackClosed;

    const finalNoMarkets =
      noMarkets || fallbackNoMarkets;

    return {
      suspended: finalSuspended,
      closed: finalClosed,
      noMarkets: finalNoMarkets,
      valid:
        finalSuspended ||
        finalClosed ||
        finalNoMarkets,
      status: finalSuspended
        ? "Suspended"
        : finalClosed
          ? "Closed"
          : finalNoMarkets
            ? "No Markets"
            : "",
    };
  }

  // =========================================================
  // COUNT VISIBLE STATUS LOCATORS
  // =========================================================

  private async getVisibleStatusCount(
    locator: Locator
  ): Promise<number> {
    const count = await locator.count();

    if (count === 0) {
      return 0;
    }

    let visibleCount = 0;

    for (let i = 0; i < count; i++) {
      const candidate = locator.nth(i);

      const visible = await candidate
        .isVisible()
        .catch(() => false);

      if (visible) {
        visibleCount++;
      }
    }

    return visibleCount;
  }

  // =========================================================
  // CHECK ANY VISIBLE ELEMENT
  // =========================================================

  private async isAnyVisible(
    locator: Locator
  ): Promise<boolean> {
    const count = await locator.count();

    for (let i = 0; i < count; i++) {
      const visible = await locator
        .nth(i)
        .isVisible()
        .catch(() => false);

      if (visible) {
        return true;
      }
    }

    return false;
  }

  // =========================================================
  // GET VISIBLE TEXT
  // =========================================================

  private async getVisibleText(
    locator: Locator
  ): Promise<string> {
    const count = await locator.count();

    for (let i = 0; i < count; i++) {
      const candidate = locator.nth(i);

      const visible = await candidate
        .isVisible()
        .catch(() => false);

      if (!visible) {
        continue;
      }

      const text =
        await candidate
          .textContent()
          .catch(() => null);

      if (text?.trim()) {
        return text.trim();
      }
    }

    return "";
  }

  // =========================================================
  // GET ROW TEXT
  // =========================================================

  private async getRowText(
    row: Locator
  ): Promise<string> {
    const text =
      await row
        .innerText()
        .catch(() => "");

    return text
      .replace(/\s+/g, " ")
      .trim();
  }

  // =========================================================
  // COMPLETE FLOW
  // =========================================================

  async validateAutoSuspendFlow(): Promise<void> {
    console.log(
      "\n🚀 START AUTO SUSPEND VALIDATION\n"
    );

    await this.verifyPageLoaded();

    await this.openInPlay();

    const found =
      await this.findSuspendedOrClosedEvent();

    if (!found) {
      console.log(
        "\n⚠️ No suspended/closed event found in any sport."
      );

      console.log(
        "ℹ️ Accepted condition - nothing to validate."
      );

      return;
    }

    await this.validateMarketStatus();

    console.log(
      "\n🎉 AUTO SUSPEND VALIDATION PASSED\n"
    );
  }
}

export class MobileAutoSuspendMarketV1Page
  extends MobileAutoSuspendMarketBasePage {}

export class MobileAutoSuspendMarketV2Page
  extends MobileAutoSuspendMarketBasePage {}

export class MobileAutoSuspendMarketPageFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileAutoSuspendMarketBasePage {
    switch (version) {
      case "v1":
        return new MobileAutoSuspendMarketV1Page(page);
      case "v2":
        return new MobileAutoSuspendMarketV2Page(page);
      case "v3":
        return new MobileAutoSuspendMarketV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI version: ${version}`,
        );
    }
  }
}
import { expect, Page, Locator } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

type CompetitionEventNames = {
  competition: string;
  events: string[];
};

type CompetitionVolumes = {
  competition: string;
  volumes: number[];
};

export abstract class MobileEventSortingBasePage {
  protected readonly page: Page;

  // Abstract locators are implemented separately by V1 / V2.
  protected abstract get inPlayButton(): Locator;
  protected abstract get eventRows(): Locator;
  protected abstract get eventFilter(): Locator;
  protected abstract get volumeFilter(): Locator;
  protected abstract get dropdown(): Locator;
  protected abstract get nameAscendingOption(): Locator;
  protected abstract get nameDescendingOption(): Locator;
  protected abstract get volumeAscendingOption(): Locator;
  protected abstract get volumeDescendingOption(): Locator;

  /** Empty In Play state: <p>No events Found</p> */
  protected get noEventsFound(): Locator {
    return this.page.getByText("No events Found", { exact: true }).first();
  }

  constructor(page: Page) {
    this.page = page;
  }

  // ---------------------------------------------------------------------------
  // Page load and In Play navigation
  // ---------------------------------------------------------------------------

  async verifyPageLoaded(): Promise<void> {
    await expect(this.inPlayButton).toBeVisible({ timeout: 30000 });
    console.log("✅ In Play button visible");
  }

  async openInPlay(): Promise<boolean> {
    console.log("⚽ Opening In Play");
    await this.inPlayButton.click();

    // In Play can legitimately show events or the empty-state message.
    await expect
      .poll(
        async () => {
          const eventCount = await this.eventRows.count();
          const noEvents = await this.noEventsFound.isVisible().catch(() => false);
          return eventCount > 0 || noEvents;
        },
        {
          timeout: 30000,
          intervals: [300, 500, 1000],
          message: "Waiting for In Play events or 'No events Found' state",
        },
      )
      .toBeTruthy();

    const noEvents = await this.noEventsFound.isVisible().catch(() => false);
    if (noEvents) {
      console.log("⚠️ No events Found - accepted normal application outcome");
      return false;
    }

    await this.waitForEventListToLoad();
    const eventCount = await this.eventRows.count();
    console.log(`✅ In Play events loaded: ${eventCount}`);
    return true;
  }

  protected async waitForEventListToLoad(): Promise<void> {
    await expect
      .poll(
        async () => this.eventRows.count(),
        {
          timeout: 30000,
          intervals: [300, 500, 1000],
          message: "Waiting for event rows to load",
        },
      )
      .toBeGreaterThan(0);
  }

  // ---------------------------------------------------------------------------
  // Event list snapshots and stabilization
  // ---------------------------------------------------------------------------

  protected async getEventRowsSnapshot(): Promise<string> {
    const rows = await this.eventRows.allTextContents();
    return rows.map((row) => row.replace(/\s+/g, " ").trim()).join(" || ");
  }

  protected async waitForEventListToStabilize(timeout = 15000): Promise<void> {
    const startTime = Date.now();
    let previousSnapshot = "";
    let stableCount = 0;

    while (Date.now() - startTime < timeout) {
      const currentSnapshot = await this.getEventRowsSnapshot();

      if (currentSnapshot && currentSnapshot === previousSnapshot) {
        stableCount++;
        if (stableCount >= 2) {
          return;
        }
      } else {
        stableCount = 0;
      }

      previousSnapshot = currentSnapshot;
      await this.page.waitForTimeout(500);
    }

    throw new Error(`Event list did not stabilize within ${timeout}ms`);
  }

  // ---------------------------------------------------------------------------
  // Read values from event rows
  // ---------------------------------------------------------------------------

  async getEventNames(): Promise<string[]> {
    await this.waitForEventListToStabilize();

    const count = await this.eventRows.count();
    const names: string[] = [];

    for (let i = 0; i < count; i++) {
      const row = this.eventRows.nth(i);
      const status = (await row.locator(".game-row__status-text").textContent().catch(() => ""))
        ?.replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (status === "closed") {
        continue;
      }

      const nameLocator = row
        .locator(".game-row__info-content .game-row__team-name")
        .first();

      if (!(await nameLocator.count())) {
        continue;
      }

      const name = (await nameLocator.textContent())?.trim();
      if (name) {
        names.push(name);
      }
    }

    return names;
  }

  async getVolumes(): Promise<number[]> {
    await this.waitForEventListToStabilize();

    // Scope the locator to the actual volume cell so odds/buttons elsewhere in a
    // game row cannot accidentally be treated as market volume values.
    const volumeCells = this.page.locator("app-game-row .game-row__volume");
    const count = await volumeCells.count();
    const volumes: number[] = [];

    for (let i = 0; i < count; i++) {
      const volumeText = (await volumeCells.nth(i).innerText()).trim();
      if (!/^[\d,.]+$/.test(volumeText)) {
        continue;
      }

      const volume = Number(volumeText.replace(/,/g, ""));
      if (Number.isFinite(volume)) {
        volumes.push(volume);
      }
    }

    return volumes;
  }

  /**
   * Return the first team/event name for each competition group.
   *
   * The mobile UI renders each `.league-group-header` followed by that
   * competition's `app-game-row` elements. Sorting is validated within each
   * competition rather than comparing unrelated competitions to each other.
   */
  protected async getEventNamesByCompetition(): Promise<CompetitionEventNames[]> {
    await this.waitForEventListToStabilize();

    return this.page
      .locator("app-markets-list .markets-list-content .league-group-header")
      .evaluateAll((headers) => {
        const groups: CompetitionEventNames[] = [];

        for (const header of headers) {
          const competition = (header.textContent ?? "").replace(/\s+/g, " ").trim();
          const events: string[] = [];
          let sibling = header.nextElementSibling;

          while (sibling && !sibling.classList.contains("league-group-header")) {
            if (sibling.matches("app-game-row")) {
              const status = sibling
                .querySelector(".game-row__status-text")
                ?.textContent?.replace(/\s+/g, " ")
                .trim()
                .toLowerCase();

              const name = sibling
                .querySelector(".game-row__info-content .game-row__team-name")
                ?.textContent?.replace(/\s+/g, " ")
                .trim();

              if (status !== "closed" && name) {
                events.push(name);
              }
            }
            sibling = sibling.nextElementSibling;
          }

          if (competition && events.length > 0) {
            groups.push({ competition, events });
          }
        }

        return groups;
      });
  }

  /** Read numeric volume cells separately for each competition group. */
  protected async getVolumesByCompetition(): Promise<CompetitionVolumes[]> {
    await this.waitForEventListToStabilize();

    return this.page
      .locator("app-markets-list .markets-list-content .league-group-header")
      .evaluateAll((headers) => {
        const groups: CompetitionVolumes[] = [];

        for (const header of headers) {
          const competition = (header.textContent ?? "").replace(/\s+/g, " ").trim();
          const volumes: number[] = [];
          let sibling = header.nextElementSibling;

          while (sibling && !sibling.classList.contains("league-group-header")) {
            if (sibling.matches("app-game-row")) {
              const text = sibling
                .querySelector(".game-row__volume")
                ?.textContent?.replace(/\s+/g, " ")
                .trim();

              if (text && /^[\d,.]+$/.test(text)) {
                const volume = Number(text.replace(/,/g, ""));
                if (Number.isFinite(volume)) {
                  volumes.push(volume);
                }
              }
            }
            sibling = sibling.nextElementSibling;
          }

          if (competition && volumes.length > 0) {
            groups.push({ competition, volumes });
          }
        }

        return groups;
      });
  }

  // ---------------------------------------------------------------------------
  // Sort actions
  // ---------------------------------------------------------------------------

  async sortNameAscending(): Promise<void> {
    console.log("Sorting Event Ascending");
    await this.eventFilter.click();
    await expect(this.dropdown).toBeVisible({ timeout: 10000 });
    await this.nameAscendingOption.click();
    await expect(this.dropdown).toBeHidden({ timeout: 10000 });
    await this.waitForEventListToStabilize();
    console.log("✅ Name ascending sorting completed");
  }

  async sortNameDescending(): Promise<void> {
    console.log("Sorting Event Descending");
    await this.eventFilter.click();
    await expect(this.dropdown).toBeVisible({ timeout: 10000 });
    await this.nameDescendingOption.click();
    await expect(this.dropdown).toBeHidden({ timeout: 10000 });
    await this.waitForEventListToStabilize();
    console.log("✅ Name descending sorting completed");
  }

  async sortVolumeAscending(): Promise<void> {
    console.log("Sorting Volume Ascending");
    await this.volumeFilter.click();
    await expect(this.dropdown).toBeVisible({ timeout: 10000 });
    await this.volumeAscendingOption.click();
    await expect(this.dropdown).toBeHidden({ timeout: 10000 });
    await this.waitForEventListToStabilize();
    console.log("✅ Volume ascending sorting completed");
  }

  async sortVolumeDescending(): Promise<void> {
    console.log("Sorting Volume Descending");
    await this.volumeFilter.click();
    await expect(this.dropdown).toBeVisible({ timeout: 10000 });
    await this.volumeDescendingOption.click();
    await expect(this.dropdown).toBeHidden({ timeout: 10000 });
    await this.waitForEventListToStabilize();
    console.log("✅ Volume descending sorting completed");
  }

  // ---------------------------------------------------------------------------
  // Logging helpers
  // ---------------------------------------------------------------------------

  protected printEventOrder(title: string, events: string[]): void {
    console.log(`\n${title}`);
    console.table(events.map((event, index) => ({ Index: index, Event: event })));
  }

  protected printVolumeOrder(title: string, volumes: number[]): void {
    console.log(`\n${title}`);
    console.table(volumes.map((volume, index) => ({ Index: index, Volume: volume })));
  }

  // ---------------------------------------------------------------------------
  // Sorting assertions
  // ---------------------------------------------------------------------------

  protected validateAscendingNames(events: string[]): void {
    for (let i = 1; i < events.length; i++) {
      const previous = events[i - 1];
      const current = events[i];
      const comparison = previous.localeCompare(current);

      expect(
        comparison,
        `Events are not sorted in ascending alphabetical order.\n` +
          `Position ${i - 1}: "${previous}"\n` +
          `Position ${i}: "${current}"`,
      ).toBeLessThanOrEqual(0);
    }
  }

  protected validateDescendingNames(events: string[]): void {
    for (let i = 1; i < events.length; i++) {
      const previous = events[i - 1];
      const current = events[i];
      const comparison = previous.localeCompare(current);

      expect(
        comparison,
        `Events are not sorted in descending alphabetical order.\n` +
          `Position ${i - 1}: "${previous}"\n` +
          `Position ${i}: "${current}"`,
      ).toBeGreaterThanOrEqual(0);
    }
  }

  protected validateAscendingVolumes(volumes: number[]): void {
    for (let i = 1; i < volumes.length; i++) {
      const previous = volumes[i - 1];
      const current = volumes[i];

      expect(
        previous,
        `Volumes are not sorted in ascending order.\n` +
          `Position ${i - 1}: ${previous}\n` +
          `Position ${i}: ${current}`,
      ).toBeLessThanOrEqual(current);
    }
  }

  protected validateDescendingVolumes(volumes: number[]): void {
    for (let i = 1; i < volumes.length; i++) {
      const previous = volumes[i - 1];
      const current = volumes[i];

      expect(
        previous,
        `Volumes are not sorted in descending order.\n` +
          `Position ${i - 1}: ${previous}\n` +
          `Position ${i}: ${current}`,
      ).toBeGreaterThanOrEqual(current);
    }
  }

  // ---------------------------------------------------------------------------
  // Name sorting validation (per competition)
  // ---------------------------------------------------------------------------

  async validateEventSorting(): Promise<void> {
    console.log("\n========== EVENT SORTING ==========");

    await this.sortNameAscending();
    const ascendingGroups = await this.getEventNamesByCompetition();
    const ascendingCount = ascendingGroups.reduce((total, group) => total + group.events.length, 0);

    expect(
      ascendingCount,
      "No events were found after ascending sorting",
    ).toBeGreaterThan(0);

    for (const group of ascendingGroups) {
      this.printEventOrder(`Ascending Event Order — ${group.competition}`, group.events);
      this.validateAscendingNames(group.events);
    }
    console.log("✅ Events are correctly sorted in ascending order within each competition");

    await this.sortNameDescending();
    const descendingGroups = await this.getEventNamesByCompetition();
    const descendingCount = descendingGroups.reduce((total, group) => total + group.events.length, 0);

    expect(
      descendingCount,
      "No events were found after descending sorting",
    ).toBeGreaterThan(0);

    for (const group of descendingGroups) {
      this.printEventOrder(`Descending Event Order — ${group.competition}`, group.events);
      this.validateDescendingNames(group.events);
    }
    console.log("✅ Events are correctly sorted in descending order within each competition");
  }

  // ---------------------------------------------------------------------------
  // Volume sorting validation (per competition)
  // ---------------------------------------------------------------------------

  async validateVolumeSorting(): Promise<void> {
    console.log("\n========== VOLUME SORTING ==========");

    await this.sortVolumeAscending();
    const ascendingGroups = await this.getVolumesByCompetition();
    const ascendingCount = ascendingGroups.reduce((total, group) => total + group.volumes.length, 0);

    expect(
      ascendingCount,
      "No numeric volumes were found after ascending sorting",
    ).toBeGreaterThan(0);

    for (const group of ascendingGroups) {
      this.printVolumeOrder(`Ascending Volume Order — ${group.competition}`, group.volumes);
      this.validateAscendingVolumes(group.volumes);
    }
    console.log("✅ Volumes are correctly sorted in ascending order within each competition");

    await this.sortVolumeDescending();
    const descendingGroups = await this.getVolumesByCompetition();
    const descendingCount = descendingGroups.reduce((total, group) => total + group.volumes.length, 0);

    expect(
      descendingCount,
      "No numeric volumes were found after descending sorting",
    ).toBeGreaterThan(0);

    for (const group of descendingGroups) {
      this.printVolumeOrder(`Descending Volume Order — ${group.competition}`, group.volumes);
      this.validateDescendingVolumes(group.volumes);
    }
    console.log("✅ Volumes are correctly sorted in descending order within each competition");
  }

  // ---------------------------------------------------------------------------
  // Full flow
  // ---------------------------------------------------------------------------

  async validateSortingFlow(): Promise<void> {
    console.log("\n🚀 START EVENT SORTING VALIDATION\n");
    await this.verifyPageLoaded();

    const hasEvents = await this.openInPlay();
    if (!hasEvents) {
      console.log("\n================================");
      console.log("✅ EVENT SORTING TEST PASSED");
      console.log("ℹ️ No events Found is an accepted application state");
      console.log("================================\n");
      return;
    }

    await this.validateEventSorting();
    await this.validateVolumeSorting();
    console.log("\n🎉 EVENT SORTING VALIDATION PASSED\n");
  }
}

export class MobileEventSortingFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileEventSortingBasePage {
    switch (version) {
      case 'v1':
        return new MobileEventSortingV1Page(page);

      case 'v2':
        return new MobileEventSortingV2Page(page);

      case 'v3':
        return new MobileEventSortingV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileEventSortingV1Page extends MobileEventSortingBasePage {
  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get eventRows(): Locator {
    return this.page.locator("app-game-row");
  }

  protected get eventFilter(): Locator {
    return this.page
      .locator("app-market-header .header-with-filter")
      .first();
  }

  protected get volumeFilter(): Locator {
    return this.page
      .locator("app-market-header .header-with-filter")
      .nth(1);
  }

  protected get dropdown(): Locator {
    return this.page.locator(
      ".filter-dropdown-container"
    );
  }

  protected get nameAscendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "NAME - ASCENDING",
      });
  }

  protected get nameDescendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "NAME - DESCENDING",
      });
  }

  protected get volumeAscendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "VOLUME - ASCENDING",
      });
  }

  protected get volumeDescendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "VOLUME - DESCENDING",
      });
  }
}

export class MobileEventSortingV2Page extends MobileEventSortingBasePage {
  // ============================================================
  // V2 LOCATORS
  // ============================================================

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  protected get eventRows(): Locator {
    return this.page.locator("app-game-row");
  }

  // These locators are kept here because the Base Page requires
  // them, but V2 currently does NOT expose sorting functionality.
  protected get eventFilter(): Locator {
    return this.page
      .locator("app-market-header .header-with-filter")
      .first();
  }

  protected get volumeFilter(): Locator {
    return this.page
      .locator("app-market-header .header-with-filter")
      .nth(1);
  }

  protected get dropdown(): Locator {
    return this.page.locator(
      ".filter-dropdown-container"
    );
  }

  protected get nameAscendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "NAME - ASCENDING",
      });
  }

  protected get nameDescendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "NAME - DESCENDING",
      });
  }

  protected get volumeAscendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "VOLUME - ASCENDING",
      });
  }

  protected get volumeDescendingOption(): Locator {
    return this.dropdown
      .locator(".filter-item")
      .filter({
        hasText: "VOLUME - DESCENDING",
      });
  }

  // ============================================================
  // V2 SORTING FLOW
  //
  // Sorting is NOT available in V2.
  // Therefore we do not attempt to click sorting filters.
  // The test passes after confirming the page/events load.
  // ============================================================

  override async validateSortingFlow(): Promise<void> {
    console.log("\n🚀 START EVENT SORTING VALIDATION - V2");

    console.log(
      "ℹ️ V2 does not support Event Sorting"
    );

    // ----------------------------------------------------------
    // Verify In Play page
    // ----------------------------------------------------------

    await this.verifyPageLoaded();

    // ----------------------------------------------------------
    // Open In Play
    // ----------------------------------------------------------

    await this.openInPlay();

    // ----------------------------------------------------------
    // Verify events are available
    // ----------------------------------------------------------

    const eventCount = await this.eventRows.count();

    console.log(`⚽ V2 Event Rows: ${eventCount}`);

    if (eventCount === 0) {
      throw new Error(
        "V2 In Play page loaded but no event rows were found"
      );
    }

    console.log(
      "✅ V2 In Play events loaded successfully"
    );

    // ----------------------------------------------------------
    // Sorting is not supported in V2
    // ----------------------------------------------------------

    console.log(
      "⏭️ Event Sorting validation skipped for V2"
    );

    console.log(
      "✅ V2 Event Sorting Test PASSED"
    );
  }
}

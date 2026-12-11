import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from "@playwright/test";

export abstract class EventSearchBasePage {
  protected page: Page;

  protected inplayLink: Locator;
  protected searchInput: Locator;
  protected resultItems: Locator;
  protected eventLinks: Locator;

  // autocomplete dropdown
  protected dropdownOptions: Locator;

  constructor(page: Page) {
    this.page = page;

    this.inplayLink = page.getByRole("link", {
      name: "In-Play",
      exact: true,
    });

    // real events only
    this.eventLinks = page.locator("a").filter({
      hasText: / v /i,
    });

    this.searchInput = page.getByRole("combobox", {
      name: /Find teams, markets, events/i,
    });

    // Angular Material dropdown
    this.dropdownOptions = page.locator("mat-option");

    this.resultItems = page.locator("mat-option");
  }

  // =============================
  // Go To Inplay
  // =============================
  async goToInplay() {
    await expect(this.inplayLink).toBeVisible();
    await this.inplayLink.click();
  }

  // =============================
  // Get First Event
  // =============================
  async getFirstEventName(): Promise<string> {
    const firstEvent = this.eventLinks.first();

    await expect(firstEvent).toBeVisible({
      timeout: 15000,
    });

    const text = await firstEvent.textContent();

    if (!text) {
      throw new Error("No event found");
    }

    const cleanName = text
      .replace(/\s+/g, " ")
      .replace("In-Play", "")
      .trim();

    console.log(`🎯 Picked Event: ${cleanName}`);

    return cleanName;
  }

  // =============================
  // Search Event
  // =============================
  async searchEvent(eventName: string) {
  await expect(this.searchInput).toBeVisible({ timeout: 30000 });

  await this.searchInput.click();
  await this.searchInput.clear();

  await this.searchInput.fill(eventName);

  console.log(`🔍 Searching for: ${eventName}`);

  // wait dropdown to appear
  const firstOption = this.page.locator("mat-option").first();

  await expect(firstOption).toBeVisible({ timeout: 15000 });

  // click FIRST result instead of exact match
  await firstOption.click();
}

  // =============================
  // Performance
  // =============================
  async measureSearchPerformance(): Promise<number> {
  const start = Date.now();

  // ✅ wait for event page instead of dropdown
  const eventHeader = this.page.locator(".event-title");

  await expect(eventHeader).toBeVisible({
    timeout: 20000,
  });

  const duration = Date.now() - start;

  console.log(`⏱ Event Page Load Time: ${duration/1000} s`);

  return duration;
}

  // =============================
  // Validate Search Result
  // =============================
 
  async validateSearchResult(eventName: string) {
  const header = this.page.locator(".event-title");

  await expect(header).toBeVisible({ timeout: 15000 });

  const text = await header.textContent();

  const normalizedText = text
    ?.replace(/\s+/g, " ")
    .replace(/-/g, " ")
    .trim()
    .toLowerCase();

  const normalizedEvent = eventName
    .replace(/\s+/g, " ")
    .replace(/-/g, " ")
    .trim()
    .toLowerCase();

  console.log(`📄 Event Page Header: ${text}`);

  expect(normalizedText).toContain(normalizedEvent);
}

  // =============================
  // Validate Style
  // =============================
  async validateResultStyle() {
    const first = this.dropdownOptions.first();

    const fontWeight = await first.evaluate((el) =>
      window.getComputedStyle(el).fontWeight
    );

    const color = await first.evaluate((el) =>
      window.getComputedStyle(el).color
    );

    console.log(`🎨 Font Weight: ${fontWeight}`);
    console.log(`🎨 Color: ${color}`);

    expect(Number(fontWeight)).toBeGreaterThanOrEqual(400);
  }
}

export class EventSearchV1Page extends EventSearchBasePage {}

export class EventSearchV2Page extends EventSearchBasePage {
  override async getFirstEventName(): Promise<string> {
    const firstEvent = this.eventLinks.first();
    await expect(firstEvent).toBeVisible({ timeout: 15000 });
    const text = (await firstEvent.innerText())
      .replace(/\s+/g, " ")
      .replace("In-Play", "")
      .trim();
    return text.split("/")[0].trim();
  }
}

export function createEventSearchPage(
  page: Page,
  version: DesktopUIVersion,
): EventSearchBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    EventSearchV1Page,
    EventSearchV2Page,
  );
}

export class EventSearchPage extends EventSearchV1Page {}

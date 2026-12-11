import { expect, Locator, Page } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export interface InPlayEventsResult {
  loadTime: number;
  events: string[];
  message?: string;
}

export abstract class MobileInPlayEventsBasePage {
  protected readonly page: Page;

  // ============================================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================================

  protected abstract get soccerTab(): Locator;
  protected abstract get tennisTab(): Locator;
  protected abstract get cricketTab(): Locator;
  protected abstract get horseTab(): Locator;

  protected abstract get inplayEvents(): Locator;

  // ============================================================
  // COMMON LOCATORS
  // ============================================================

  protected get noEventsText(): Locator {
    return this.page.getByText("No events Found");
  }

  protected get inPlayButton(): Locator {
    return this.page.getByRole("button", {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }

  constructor(page: Page) {
    this.page = page;
  }

  // ============================================================
  // WAIT FOR INPLAY EVENTS
  // ============================================================

  protected async waitForInPlayEvents(): Promise<string[]> {
    const timeout = 10000;
    const interval = 500;

    const startPoll = Date.now();

    while (Date.now() - startPoll < timeout) {
      // --------------------------------------------------------
      // Check for events
      // --------------------------------------------------------

      const count = await this.inplayEvents.count();

      if (count > 0) {
        const events =
          await this.inplayEvents.allTextContents();

        const cleanedEvents = events
          .map((event) => event.trim())
          .filter(Boolean);

        if (cleanedEvents.length > 0) {
          return cleanedEvents;
        }
      }

      // --------------------------------------------------------
      // Check for "No events Found"
      // --------------------------------------------------------

      if (
        await this.noEventsText
          .isVisible()
          .catch(() => false)
      ) {
        return [];
      }

      await this.page.waitForTimeout(interval);
    }

    return [];
  }

  // ============================================================
  // OPEN INPLAY FOR ONE SPORT
  // ============================================================

  protected async openInPlayForSport(
    sportLocator: Locator,
    sportName: string,
  ): Promise<string[] | null> {
    console.log(`\n⚽ Checking ${sportName}`);

    await expect(sportLocator).toBeVisible({
      timeout: 15000,
    });

    await sportLocator.click();

    await expect(this.inPlayButton).toBeVisible({
      timeout: 15000,
    });

    await this.inPlayButton.click();

    const events = await this.waitForInPlayEvents();

    if (events.length > 0) {
      console.log(
        `✅ ${sportName}: Found ${events.length} event(s)`,
      );

      console.log(events);

      return events;
    }

    console.log(
      `ℹ️ No inplay events found for ${sportName}`,
    );

    return null;
  }

  // ============================================================
  // OPEN AND MEASURE LOAD TIME
  // ============================================================

  async openAndMeasureLoadTime(): Promise<InPlayEventsResult> {
    console.log(
      "\n🚀 START INPLAY EVENTS LOAD VALIDATION\n",
    );

    const startTime = Date.now();

    const sports = [
      {
        locator: this.soccerTab,
        name: "Soccer",
      },
      {
        locator: this.tennisTab,
        name: "Tennis",
      },
      {
        locator: this.cricketTab,
        name: "Cricket",
      },
      {
        locator: this.horseTab,
        name: "Horse Racing",
      },
    ];

    // ==========================================================
    // TRY EACH SPORT
    // ==========================================================

    for (const sport of sports) {
      const events = await this.openInPlayForSport(
        sport.locator,
        sport.name,
      );

      if (events && events.length > 0) {
        const loadTime =
          Number(
            (
              (Date.now() - startTime) /
              1000
            ).toFixed(2),
          );

        console.log(
          `\n⏱ Inplay events loaded in ${loadTime} seconds`,
        );

        return {
          loadTime,
          events,
        };
      }

      console.log(
        `➡️ Trying next sport...`,
      );
    }

    // ==========================================================
    // NO EVENTS FOUND
    // ==========================================================

    const loadTime =
      Number(
        (
          (Date.now() - startTime) /
          1000
        ).toFixed(2),
      );

    console.log(
      `\n⏱ No inplay events found after checking all sports`,
    );

    console.log(
      `⏱ Total time: ${loadTime} seconds`,
    );

    return {
      loadTime,
      events: [],
      message: "No events Found for all sports",
    };
  }
}

export class MobileInPlayEventsFactory {

  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileInPlayEventsBasePage {

    switch (version) {
      case "v1":
        console.log(
          "🔧 Using Mobile Inplay Events V1 POM",
        );

        return new MobileInPlayEventsV1Page(page);

      case "v2":
        console.log(
          "🔧 Using Mobile Inplay Events V2 POM",
        );

        return new MobileInPlayEventsV2Page(page);

      case "v3":
        return new MobileInPlayEventsV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`,
        );
    }
  }
}

export class MobileInPlayEventsV1Page
  extends MobileInPlayEventsBasePage {

  // ============================================================
  // V1 SPORT TABS
  // ============================================================

  protected get soccerTab(): Locator {
    return this.page.getByLabel(
      "Soccer tab",
      {
        exact: true,
      },
    );
  }

  protected get tennisTab(): Locator {
    return this.page.getByLabel(
      "Tennis tab",
      {
        exact: true,
      },
    );
  }

  protected get cricketTab(): Locator {
    return this.page.getByLabel(
      "Cricket tab",
      {
        exact: true,
      },
    );
  }

  protected get horseTab(): Locator {
    return this.page.getByRole(
      "tab",
      {
        name: /Horse  tab/i,
      },
    );
  }

  // ============================================================
  // V1 INPLAY EVENTS
  // ============================================================

  protected get inplayEvents(): Locator {
    return this.page.locator(
      "div.primary-bottom-bordered",
    );
  }
}

export class MobileInPlayEventsV2Page
  extends MobileInPlayEventsBasePage {

  // ============================================================
  // V2 SPORT TABS
  // ============================================================

  protected get soccerTab(): Locator {
    return this.page.getByLabel(
      "Soccer tab",
      {
        exact: true,
      },
    );
  }

  protected get tennisTab(): Locator {
    return this.page.getByLabel(
      "Tennis tab",
      {
        exact: true,
      },
    );
  }

  protected get cricketTab(): Locator {
    return this.page.getByLabel(
      "Cricket tab",
      {
        exact: true,
      },
    );
  }

  protected get horseTab(): Locator {
    return this.page.getByLabel(
      "Horse tab",
      {
        exact: true,
      },
    );
  }

  // ============================================================
  // V2 INPLAY EVENTS
  // ============================================================

  protected get inplayEvents(): Locator {
    return this.page.locator(
      "ion-text.event-name",
    );
  }
}

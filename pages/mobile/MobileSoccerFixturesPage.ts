import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileSoccerFixturesBasePage {
  constructor(protected readonly page: Page) {}

  // ============================================
  // VERSION-SPECIFIC LOCATORS
  // ============================================

  protected abstract get menuButton(): Locator;
  protected abstract get todayFixtures(): Locator;
  protected abstract get tomorrowFixtures(): Locator;
  protected abstract get eventButtons(): Locator;
  protected abstract get eventTitle(): Locator;
  protected abstract get eventDetail(): Locator;

  // ============================================
  // COMMON LOCATORS
  // ============================================

  protected get sportsMenu(): Locator {
    return this.page.getByText("Sports", {
      exact: true,
    });
  }

  protected get soccerFixturesMenu(): Locator {
    return this.page.getByText("Soccer - Fixtures", {
      exact: true,
    });
  }

  // ============================================
  // PAGE VERIFICATION
  // ============================================

  async verifyPageLoaded(): Promise<void> {
    await expect(this.menuButton).toBeVisible({
      timeout: 30000,
    });

    console.log("✅ Soccer Fixtures page loaded");
  }

  // ============================================
  // OPEN SOCCER FIXTURES
  // ============================================

  async openSoccerFixtures(): Promise<void> {
    console.log("⚽ Opening Soccer Fixtures");

    await this.menuButton.click();

    await expect(this.sportsMenu).toBeVisible({
      timeout: 30000,
    });

    await this.sportsMenu.click();

    await expect(this.soccerFixturesMenu).toBeVisible({
      timeout: 30000,
    });

    await this.soccerFixturesMenu.click();

    await this.waitForFixturesPage();

    console.log("✅ Soccer Fixtures Loaded");
  }

  // ============================================
  // WAIT FOR FIXTURES PAGE
  // ============================================

  protected async waitForFixturesPage(): Promise<void> {
    await expect(
      this.todayFixtures.or(this.tomorrowFixtures).first()
    ).toBeVisible({
      timeout: 30000,
    });
  }

  // ============================================
  // TODAY
  // ============================================


async openTodayFixture(): Promise<void> {
  console.log("📅 Opening Today Fixtures");

  await expect(this.todayFixtures).toBeVisible({
    timeout: 30000,
  });

  console.log("📅 Today fixture found");

  await this.todayFixtures.click();

  console.log("🖱️ Today fixture clicked");

  // Wait for Angular/Ionic to render the expanded fixture list
  await expect(this.eventButtons.first()).toBeVisible({
    timeout: 30000,
  });

  const count = await this.eventButtons.count();

  console.log(`⚽ Today Events Found: ${count}`);

  console.log("✅ Today Fixtures Opened");
}


async openTomorrowFixture(): Promise<void> {
  console.log("📅 Opening Tomorrow Fixtures");

  await expect(this.tomorrowFixtures).toBeVisible({
    timeout: 30000,
  });

  console.log("📅 Tomorrow fixture found");

  await this.tomorrowFixtures.click();

  console.log("🖱️ Tomorrow fixture clicked");

  await expect(this.eventButtons.first()).toBeVisible({
    timeout: 30000,
  });

  const count = await this.eventButtons.count();

  console.log(`⚽ Tomorrow Events Found: ${count}`);

  console.log("✅ Tomorrow Fixtures Opened");
}




  // ============================================
  // OPEN FIRST EVENT
  // ============================================

  async openFirstEvent(): Promise<void> {
    const events = this.eventButtons;

    await expect(events.first()).toBeVisible({
      timeout: 30000,
    });

    const count = await events.count();

    console.log(`⚽ Events Found: ${count}`);

    if (count === 0) {
      throw new Error("❌ No soccer fixture events found");
    }

    const firstEvent = events.first();

    const eventText = (
      await firstEvent.innerText().catch(() => "")
    ).trim();

    console.log(`⚽ Opening Event: ${eventText}`);

    await firstEvent.click();

    await expect(
      this.eventTitle.or(this.eventDetail).first()
    ).toBeVisible({
      timeout: 30000,
    });

    console.log("✅ Event Page Loaded");
  }

  // ============================================
  // VALIDATE TODAY EVENT
  // ============================================

  async validateTodayEvent(): Promise<void> {
    console.log("🔎 Validating Today Event");

    await expect(this.eventTitle).toBeVisible({
      timeout: 30000,
    });

    await this.validateEventDate();

    console.log("✅ Today Event Validated");
  }

  // ============================================
  // VALIDATE TOMORROW EVENT
  // ============================================

  async validateTomorrowEvent(): Promise<void> {
    console.log("🔎 Validating Tomorrow Event");

    await expect(this.eventTitle).toBeVisible({
      timeout: 30000,
    });

    await this.validateEventDate();

    console.log("✅ Tomorrow Event Validated");
  }

  // ============================================
  // VERSION-SPECIFIC DATE VALIDATION
  // ============================================

  protected abstract validateEventDate(): Promise<void>;

  // ============================================
  // RETURN TO FIXTURES
  // ============================================

  async returnToFixtures(): Promise<void> {
    console.log("↩️ Returning to Soccer Fixtures");

    await this.page.goBack();

    await expect(
      this.todayFixtures.or(this.tomorrowFixtures).first()
    ).toBeVisible({
      timeout: 30000,
    });

    console.log("✅ Returned to Soccer Fixtures");
  }

  // ============================================
  // FULL FLOW - OPTIONAL
  // ============================================

  async validateTodayFixtures(): Promise<void> {
    await this.openSoccerFixtures();
    await this.openTodayFixture();
    await this.openFirstEvent();
    await this.validateTodayEvent();
  }

  async validateTomorrowFixtures(): Promise<void> {
    await this.returnToFixtures();
    await this.openTomorrowFixture();
    await this.openFirstEvent();
    await this.validateTomorrowEvent();
  }

  async validateSoccerFixturesFlow(): Promise<void> {
    await this.validateTodayFixtures();
    await this.validateTomorrowFixtures();
  }
}

export class MobileSoccerFixturesPageFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileSoccerFixturesBasePage {
    switch (version) {
      case 'v1':
        console.log(
          '🔧 Using Mobile Soccer Fixtures V1 POM',
        );

        return new MobileSoccerFixturesV1Page(page);

      case 'v2':
        console.log(
          '🔧 Using Mobile Soccer Fixtures V2 POM',
        );

        return new MobileSoccerFixturesV2Page(page);

      case 'v3':
        return new MobileSoccerFixturesV2Page(page);

      default:
        throw new Error(
          `❌ Unsupported Mobile UI version: ${version}`,
        );
    }
  }
}

export class MobileSoccerFixturesV1Page
  extends MobileSoccerFixturesBasePage
{
  // ============================================
  // MENU
  // ============================================

  protected get menuButton(): Locator {
    return this.page.getByRole("button", {
      name: "menu",
      exact: true,
    });
  }

  // ============================================
  // TODAY
  // Codegen:
  // getByText('Fixtures 14 September').click()
  // ============================================

  protected get todayFixtures(): Locator {
    const today = new Date();

    const todayText = today.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
    });

    return this.page.getByText(
      `Fixtures ${todayText}`,
      {
        exact: true,
      }
    );
  }

  // ============================================
  // TOMORROW
  //
  // Codegen:
  // locator('div')
  //   .filter({ hasText: /^Fixtures 15 September$/ })
  //   .nth(1)
  // ============================================

  protected get tomorrowFixtures(): Locator {
    const tomorrow = new Date();

    tomorrow.setDate(tomorrow.getDate() + 1);

    const tomorrowText = tomorrow.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
    });

    return this.page
      .locator("div")
      .filter({
        hasText: new RegExp(
          `^Fixtures ${tomorrowText}$`
        ),
      })
      .nth(1);
  }

  // ============================================
  // EVENTS
  //
  // Codegen:
  // getByRole('button', {
  //   name: 'Al Ahli v Pakhtakor'
  // })
  // ============================================

  protected get eventButtons(): Locator {
    return this.page.getByRole("button").filter({
      hasText: /\S+\s+v\s+\S+/i,
    });
  }

  // ============================================
  // EVENT TITLE
  // ============================================

  protected get eventTitle(): Locator {
    return this.page
      .locator("div.w-full.flex.flex-col")
      .filter({
        has: this.page.locator("app-countdown"),
      })
      .locator("p")
      .first();
  }

  // ============================================
  // EVENT DETAIL
  // ============================================

  protected get eventDetail(): Locator {
    return this.page.locator("app-countdown").first();
  }

  // ============================================
  // V1 DATE VALIDATION
  // ============================================

  protected async validateEventDate(): Promise<void> {
    await expect(this.eventDetail).toBeVisible({
      timeout: 30000,
    });

    console.log("✅ V1 event countdown/date displayed");
  }
}

export class MobileSoccerFixturesV2Page
  extends MobileSoccerFixturesBasePage {

  protected readonly menuButton: Locator;

  protected readonly todayFixtures: Locator;

  protected readonly tomorrowFixtures: Locator;

  protected readonly eventButtons: Locator;

  protected readonly eventTitle: Locator;

  protected readonly eventDetail: Locator;

  private readonly eventDate: Locator;

  constructor(page: Page) {
    super(page);

    // ============================================
    // MENU
    // ============================================

    this.menuButton = page.locator('ion-menu-button');

    // ============================================
    // DATE TABS
    // ============================================

    const today = new Date();

    const tomorrow = new Date(today);

    tomorrow.setDate(
      tomorrow.getDate() + 1,
    );

    const todayText =
      `Fixtures ${today.toLocaleDateString(
        'en-GB',
        {
          day: 'numeric',
          month: 'long',
        },
      )}`;

    const tomorrowText =
      `Fixtures ${tomorrow.toLocaleDateString(
        'en-GB',
        {
          day: 'numeric',
          month: 'long',
        },
      )}`;

    this.todayFixtures = page
      .getByText(todayText, {
        exact: true,
      })
      .first();

    this.tomorrowFixtures = page
      .getByText(tomorrowText, {
        exact: true,
      })
      .first();

    // ============================================
    // EVENTS
    // ============================================

    this.eventButtons = page
      .getByRole('button')
      .filter({
        hasText: /v/,
      });

    // ============================================
    // EVENT DETAIL
    // ============================================

    this.eventDetail = page.locator(
      '.exchange-event-header__title-row',
    );

    this.eventTitle = page.locator(
      '.exchange-event-header__title p',
    );

    this.eventDate = page.locator(
      '.exchange-event-header__date',
    );
  }

  protected async validateEventDate(): Promise<void> {
    await expect(this.eventDate).toBeVisible({
      timeout: 15000,
    });
  }
}

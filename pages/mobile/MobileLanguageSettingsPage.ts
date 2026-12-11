import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileLanguageSettingsBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Version-specific menu button.
   */
  protected abstract get menuButton(): Locator;

  /**
   * Version-specific visible mobile menu container.
   *
   * V1/V2 can override this if their menu container differs.
   */
  protected get mobileMenu(): Locator {
    return this.page.locator("ion-menu").filter({ visible: true }).first();
  }

  // =============================
  // 🔹 Open Settings
  // =============================
 

  async openSettings(): Promise<void> {
  console.log("\n📱 Opening Settings...");

  await expect(this.menuButton).toBeVisible({
    timeout: 30000,
  });

  await expect(this.menuButton).toBeEnabled({
    timeout: 30000,
  });

  console.log("☰ Mobile menu button visible");

  await this.menuButton.click();

  console.log("☰ Mobile menu clicked");

  // Wait for Ionic menu animation
  await this.page.waitForTimeout(500);

  const settings = this.page
    .getByText(/^(Settings|Configuración)$/, {
      exact: true,
    })
    .first();

  await expect(settings).toBeVisible({
    timeout: 15000,
  });

  console.log("⚙️ Settings menu item visible");

  await settings.click();

  console.log("✅ Settings opened");
}

  // =============================
  // 🔹 Open Language
  // =============================
  async openLanguage(): Promise<void> {
    console.log("\n🌐 Opening Language...");

    const language = this.page
      .getByText(/^(Language|Idioma)$/i, { exact: true })
      .filter({ visible: true })
      .first();

    await expect(language).toBeVisible({
      timeout: 15000,
    });

    console.log("🌐 Language option visible");

    await language.click();

    console.log("✅ Language opened");
  }

  // =============================
  // 🔹 Change to Spanish
  // =============================
  async changeToSpanish(): Promise<void> {
    console.log("\n🌐 Changing to Spanish...");

    const spanish = this.page
      .locator("div")
      .filter({ hasText: /^Spanish$/ })
      .filter({ visible: true })
      .first();

    await expect(spanish).toBeVisible({
      timeout: 15000,
    });

    await spanish.click();

    console.log("🇪🇸 Spanish selected");

    await this.waitForSpanishUI();
  }

  // =============================
  // 🔹 Change to English
  // =============================
  async changeToEnglish(): Promise<void> {
    console.log("\n🌐 Changing to English...");

    const english = this.page
      .locator("div")
      .filter({ hasText: /^Inglés$/ })
      .filter({ visible: true })
      .first();

    await expect(english).toBeVisible({
      timeout: 15000,
    });

    await english.click();

    console.log("🇬🇧 English selected");

    await this.waitForEnglishUI();
  }

  // =============================
  // 🔁 Wait for Spanish UI
  // =============================
  async waitForSpanishUI(): Promise<void> {
    console.log("\n⏳ Waiting for Spanish UI...");

    await expect
      .poll(
        async () => {
          return await this.page
            .getByText("Inicio", { exact: true })
            .count();
        },
        {
          timeout: 30000,
        },
      )
      .toBeGreaterThan(0);

    console.log("✔ Spanish UI loaded");
  }

  // =============================
  // 🔁 Wait for English UI
  // =============================
  async waitForEnglishUI(): Promise<void> {
    console.log("\n⏳ Waiting for English UI...");

    await expect
      .poll(
        async () => {
          return await this.page
            .getByText("Home", { exact: true })
            .count();
        },
        {
          timeout: 30000,
        },
      )
      .toBeGreaterThan(0);

    console.log("✔ English UI loaded");
  }

  // =============================
  // 🔎 Verify Spanish UI
  // =============================
  async verifySpanishUI(): Promise<void> {
    console.log("\n🔎 Verifying Spanish UI...");

    await expect(
      this.page.getByText("Inicio", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Fútbol", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Criquet", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Home", { exact: true }),
    ).toHaveCount(0);

    await expect(
      this.page.getByText("Soccer", { exact: true }),
    ).toHaveCount(0);

    console.log("✔ Spanish UI verified");
  }

  // =============================
  // 🔎 Verify English UI
  // =============================
  async verifyEnglishUI(): Promise<void> {
    console.log("\n🔎 Verifying English UI...");

    await expect(
      this.page.getByText("Home", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Soccer", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Cricket", { exact: true }),
    ).toBeVisible();

    await expect(
      this.page.getByText("Inicio", { exact: true }),
    ).toHaveCount(0);

    await expect(
      this.page.getByText("Fútbol", { exact: true }),
    ).toHaveCount(0);

    console.log("✔ English UI verified");
  }
}

export class MobileLanguageSettingsFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileLanguageSettingsBasePage {

    switch (version) {
      case 'v1':
        return new MobileLanguageSettingsV1Page(page);

      case 'v2':
        return new MobileLanguageSettingsV2Page(page);

      case 'v3':
        return new MobileLanguageSettingsV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileLanguageSettingsV1Page
  extends MobileLanguageSettingsBasePage {

  protected get menuButton(): Locator {
    return this.page.getByRole("button", {
      name: "menu",
      exact: true,
    });
  }

  protected get settingsMenuItem(): Locator {
    return this.page
      .locator("ion-menu")
      .getByText(/^(Settings|Configuración)$/, {
        exact: true,
      })
      .first();
  }
}

export class MobileLanguageSettingsV2Page
  extends MobileLanguageSettingsBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

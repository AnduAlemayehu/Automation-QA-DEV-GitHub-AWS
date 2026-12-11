import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export type ProfileData = {
  dateLabel: string;
  phone: string;
  country: string;
  twoFactor?: "enable" | "disable";
};

export abstract class MobileMyProfileBasePage {
  protected readonly page: Page;

  protected readonly myProfileMenuItem: Locator;

  protected readonly calendarIcon: Locator;
  protected readonly phoneInput: Locator;
  protected readonly countryDropdown: Locator;

  protected readonly saveButton: Locator;
  protected readonly successToast: Locator;
  protected readonly editButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // ============================================================
    // MY PROFILE MENU
    // ============================================================

    this.myProfileMenuItem = page.getByText(
      "My Profile",
      {
        exact: true,
      },
    );

    // ============================================================
    // EDIT MODE
    // ============================================================

    this.editButton = page.locator(
      'ion-header [slot="end"]',
    );

    // ============================================================
    // PROFILE FIELDS
    // ============================================================

    this.calendarIcon = page.locator(
      'ion-button[size="small"][fill="outline"][color="medium"]',
    );

    this.phoneInput = page.locator(
      'input[placeholder*="phone" i], input[placeholder*="mobile" i], input[type="tel"], input[inputmode="tel"]',
    ).first();

    this.countryDropdown = page.locator(
      "#select-label",
    );

    // ============================================================
    // SAVE
    // ============================================================

    this.saveButton = page.getByRole(
      "button",
      {
        name: "SAVE",
        exact: true,
      },
    );

    // ============================================================
    // SUCCESS
    // ============================================================

    this.successToast = page.getByText(
      /profile updated|success|saved/i,
    );
  }

  /**
   * Version-specific menu button.
   */
  protected abstract get menuButton(): Locator;

  // ============================================================
  // WAIT FOR PROFILE PAGE
  // ============================================================

  protected async waitForProfilePage(): Promise<void> {
    console.log(
      "⏳ Waiting for My Profile page...",
    );

    await expect(
      this.editButton,
    ).toBeVisible({
      timeout: 30000,
    });

    console.log(
      "✅ My Profile page loaded",
    );
  }

  // ============================================================
  // WAIT FOR EDIT FORM
  // ============================================================

  protected async waitForEditForm(): Promise<void> {
    console.log(
      "⏳ Waiting for profile edit form...",
    );

    await expect(
      this.phoneInput,
    ).toBeVisible({
      timeout: 30000,
    });

    await expect(
      this.phoneInput,
    ).toBeEditable({
      timeout: 30000,
    });

    console.log(
      "✅ Profile edit form loaded",
    );
  }

  // ============================================================
  // OPEN PROFILE
  // ============================================================

  async open(): Promise<void> {
    console.log(
      "\n================================",
    );
    console.log(
      "👤 OPENING MY PROFILE",
    );
    console.log(
      "================================",
    );

    // ----------------------------------------------------------
    // 1. WAIT FOR HOME / MENU
    // ----------------------------------------------------------

    await expect(
      this.menuButton,
    ).toBeVisible({
      timeout: 30000,
    });

    console.log(
      "✅ Mobile menu available",
    );

    // ----------------------------------------------------------
    // 2. OPEN MENU
    // ----------------------------------------------------------

    await this.menuButton.click();

    console.log(
      "☰ Mobile menu opened",
    );

    // ----------------------------------------------------------
    // 3. MY PROFILE
    // ----------------------------------------------------------

    await expect(
      this.myProfileMenuItem,
    ).toBeVisible({
      timeout: 15000,
    });

    console.log(
      "👤 My Profile menu item visible",
    );

    await this.myProfileMenuItem.click();

    console.log(
      "➡️ My Profile selected",
    );

    // ----------------------------------------------------------
    // 4. WAIT FOR PROFILE PAGE
    // ----------------------------------------------------------

    await this.waitForProfilePage();

    // ----------------------------------------------------------
    // 5. ENTER EDIT MODE
    // ----------------------------------------------------------

    await this.editButton.click();

    console.log(
      "✏️ Edit mode opened",
    );

    // ----------------------------------------------------------
    // 6. WAIT FOR FORM
    // ----------------------------------------------------------

    await this.waitForEditForm();
  }

  // ============================================================
  // UPDATE PROFILE
  // ============================================================

  async updateProfile(
    data: ProfileData,
  ): Promise<void> {
    console.log(
      "\n================================",
    );
    console.log(
      "✏️ UPDATING PROFILE",
    );
    console.log(
      "================================",
    );

    // ----------------------------------------------------------
    // DATE OF BIRTH
    // ----------------------------------------------------------

    console.log(
      `📅 Updating date: ${data.dateLabel}`,
    );

    await expect(
      this.calendarIcon,
    ).toBeVisible({
      timeout: 15000,
    });

    await this.calendarIcon.click();

    const datePicker =
      this.page.locator(
        "ion-datetime",
      );

    await expect(
      datePicker,
    ).toBeVisible({
      timeout: 15000,
    });

    await datePicker.evaluate(
      (
        el,
        dateValue,
      ) => {
        (el as any).value = dateValue;
      },
      "1996-04-09",
    );

    await this.page.getByRole(
      "button",
      {
        name: "Done",
        exact: true,
      },
    ).click();

    console.log(
      "✅ Date updated",
    );

    // ----------------------------------------------------------
    // PHONE
    // ----------------------------------------------------------

    console.log(
      `📱 Updating phone: ${data.phone}`,
    );

    await expect(
      this.phoneInput,
    ).toBeVisible({
      timeout: 15000,
    });

    await expect(
      this.phoneInput,
    ).toBeEditable({
      timeout: 15000,
    });

    await this.phoneInput.fill(
      data.phone,
    );

    console.log(
      "✅ Phone updated",
    );

    // ----------------------------------------------------------
    // COUNTRY
    // ----------------------------------------------------------

    console.log(
      `🌍 Updating country: ${data.country}`,
    );

    await expect(
      this.countryDropdown,
    ).toBeVisible({
      timeout: 15000,
    });

    await this.countryDropdown.click();

    await expect(
      this.page.getByRole(
        "radio",
        {
          name: data.country,
          exact: true,
        },
      ),
    ).toBeVisible({
      timeout: 15000,
    });

    await this.page.getByRole(
      "radio",
      {
        name: data.country,
        exact: true,
      },
    ).click();

    await this.page.getByRole(
      "button",
      {
        name: "OK",
        exact: true,
      },
    ).click();

    console.log(
      "✅ Country updated",
    );

    // ----------------------------------------------------------
    // TWO FACTOR
    // ----------------------------------------------------------

    if (
      data.twoFactor === "enable"
    ) {
      console.log(
        "🔐 Enabling Two Factor",
      );

      await this.page.getByRole(
        "radio",
        {
          name: "Enable",
          exact: true,
        },
      ).click();
    }

    if (
      data.twoFactor === "disable"
    ) {
      console.log(
        "🔐 Disabling Two Factor",
      );

      await this.page.getByRole(
        "radio",
        {
          name: "Disable",
          exact: true,
        },
      ).click();
    }

    // ----------------------------------------------------------
    // SAVE
    // ----------------------------------------------------------

    await expect(
      this.saveButton,
    ).toBeVisible({
      timeout: 15000,
    });

    await expect(
      this.saveButton,
    ).toBeEnabled({
      timeout: 15000,
    });

    console.log(
      "💾 Saving profile...",
    );

    await this.saveButton.click();

    console.log(
      "✅ SAVE clicked",
    );
  }

  // ============================================================
  // VERIFY PROFILE SAVED
  // ============================================================

  async verifyProfileSaved(
    updatedPhone: string,
  ): Promise<void> {
    console.log(
      "\n================================",
    );
    console.log(
      "🔎 VERIFYING PROFILE UPDATE",
    );
    console.log(
      "================================",
    );

    await expect(this.saveButton).not.toBeVisible({
      timeout: 15000,
    });

    let value: string;
    if (await this.phoneInput.isVisible()) {
      value = await this.phoneInput.inputValue();
    } else {
      const displayedPhone = this.page.getByText(updatedPhone, {
        exact: false,
      }).first();
      await expect(displayedPhone).toBeVisible({
        timeout: 15000,
      });
      value = (await displayedPhone.textContent())?.trim() ?? "";
    }

    console.log(
      `📱 Saved phone: ${value}`,
    );

    const normalizedValue =
      value.replace(/\s/g, "");

    const normalizedPhone =
      updatedPhone.replace(/\s/g, "");

    expect(
      normalizedValue,
      "❌ Updated phone number was not saved correctly",
    ).toContain(
      normalizedPhone,
    );

    console.log(
      "✅ Profile changes successfully saved",
    );
  }
}

export class MobileMyProfileFactory {
  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileMyProfileBasePage {

    switch (version) {
      case 'v1':
        return new MobileMyProfileV1Page(page);

      case 'v2':
        return new MobileMyProfileV2Page(page);

      case 'v3':
        return new MobileMyProfileV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileMyProfileV1Page
  extends MobileMyProfileBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }
}

export class MobileMyProfileV2Page
  extends MobileMyProfileBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

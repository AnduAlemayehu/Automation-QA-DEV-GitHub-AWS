import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileChangePasswordBasePage {
  protected readonly page: Page;

  protected readonly changePasswordMenuItem: Locator;

  protected readonly oldPasswordInput: Locator;
  protected readonly newPasswordInput: Locator;
  protected readonly confirmPasswordInput: Locator;

  protected readonly saveButton: Locator;
  protected readonly successToast: Locator;

  constructor(page: Page) {
    this.page = page;

    this.changePasswordMenuItem = page.getByText(
      'Change Password',
      { exact: true }
    );

    this.oldPasswordInput = page.locator('#ion-input-0');
    this.newPasswordInput = page.locator('#ion-input-1');
    this.confirmPasswordInput = page.locator('#ion-input-2');

    this.saveButton = page.getByRole('button', {
      name: 'Save',
      exact: true,
    });

    this.successToast = page.getByText(
      /password changed successfully|updated/i
    );
  }

  /**
   * Version-specific menu locator.
   */
  protected abstract get menuButton(): Locator;

  async open() {
    await expect(this.menuButton).toBeVisible({
      timeout: 15000,
    });

    await this.menuButton.click();

    await expect(this.changePasswordMenuItem).toBeVisible({
      timeout: 15000,
    });

    await this.changePasswordMenuItem.click();
  }

  async changePassword(
    oldPassword: string,
    newPassword: string
  ) {
    await expect(this.oldPasswordInput).toBeVisible({
      timeout: 10000,
    });

    await expect(this.oldPasswordInput).toBeEnabled({
      timeout: 5000,
    });

    await this.oldPasswordInput.fill(oldPassword);

    await this.newPasswordInput.fill(newPassword);

    await this.confirmPasswordInput.fill(newPassword);

    await expect(this.saveButton).toBeEnabled({
      timeout: 5000,
    });

    await this.saveButton.click();
  }

  async verifyPasswordChanged() {
    await expect(this.successToast).toBeVisible({
      timeout: 10000,
    });

    console.log('✅ Password changed successfully.');
  }
}

export class MobileChangePasswordFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileChangePasswordBasePage {

    switch (version) {
      case 'v1':
        return new MobileChangePasswordV1Page(page);

      case 'v2':
        return new MobileChangePasswordV2Page(page);

      case 'v3':
        return new MobileChangePasswordV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileChangePasswordV1Page
  extends MobileChangePasswordBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }
}

export class MobileChangePasswordV2Page
  extends MobileChangePasswordBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }
}

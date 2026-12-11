import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

interface ProfileData {
  email: string;
  country: string;
  dateOfBirth: string;
  phoneNumber: string;
}

export abstract class MyAccountBasePage {
  protected page: Page;

  protected profileMenuButton: Locator;
  protected myAccountMenuItem: Locator;
  protected editButton: Locator;
  protected emailInput: Locator;
  protected countryDropdown: Locator;
  protected saveButton: Locator;
  protected successToast: Locator;

  constructor(page: Page) {
    this.page = page;

    this.profileMenuButton = page.getByRole('button').filter({ hasText: /^$/ });
    this.myAccountMenuItem = page.getByRole('menuitem', { name: 'My Account' });
    this.editButton = page.getByRole('button', { name: 'Edit' });

    this.emailInput = page.getByRole('textbox', { name: 'Email' });
    this.countryDropdown = page.getByRole('combobox', { name: 'Country' });
    this.saveButton = page.getByRole('button', { name: 'Save' });

    this.successToast = page.getByText(
      /Account Information Updated Successfully!/i
    );
  }

  async openMyAccount() {
    await this.profileMenuButton.click();
    await this.myAccountMenuItem.click();
  }

  async editProfile(data: ProfileData) {
    await this.editButton.click();

    // Email
    await this.emailInput.fill(data.email);

    // Country
    await this.countryDropdown.click();
    await this.page.getByRole('option', {
      name: data.country,
      exact: true,
    }).click();

    // Date of birth
    const dobInput = this.page.getByRole('textbox', {
      name: 'Select date of birth',
    });
    await dobInput.fill(data.dateOfBirth);
    await dobInput.press('Enter');

    // Phone number
    const phoneInput = this.page
      .locator('div.mat-mdc-text-field-wrapper')
      .filter({ hasText: 'Phone Number' })
      .locator('input');

    await phoneInput.fill(data.phoneNumber);
  }

  async saveChanges() {
    await this.saveButton.click();
  }

  async verifyProfileSaved() {
    await expect(this.successToast).toBeVisible();
  }
}

export class MyAccountV1Page extends MyAccountBasePage {}

export class MyAccountV2Page extends MyAccountBasePage {
  override async openMyAccount() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "My Account",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }
}

export function createMyAccountPage(
  page: Page,
  version: DesktopUIVersion,
): MyAccountBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    MyAccountV1Page,
    MyAccountV2Page,
  );
}

export class MyAccountPage extends MyAccountV1Page {}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from '@playwright/test';

export abstract class ChangePasswordBasePage {
  protected page: Page;

  protected profileMenuButton: Locator;
  protected changePasswordMenuItem: Locator;

  protected oldPasswordInput: Locator;
  protected newPasswordInput: Locator;
  protected confirmPasswordInput: Locator;
  protected changeButton: Locator;
  protected successToast: Locator;

  constructor(page: Page) {
    this.page = page;

    this.profileMenuButton = page.getByRole('button').filter({ hasText: /^$/ });// FIXED
    this.changePasswordMenuItem = page.getByRole('menuitem', {
      name: 'Change Password',
    });

    this.oldPasswordInput = page.getByRole('textbox', {
      name: 'Old Password',
    });
    this.newPasswordInput = page.getByRole('textbox', {
      name: 'New Password',
    });
    this.confirmPasswordInput = page.getByRole('textbox', {
      name: 'Confirm Password',
    });

    this.changeButton = page.getByRole('button', { name: 'Change' });

    this.successToast = page.locator('.mat-mdc-snack-bar-label').first(); // FIXED
  }

  async openChangePassword() {
    await expect(this.profileMenuButton).toBeVisible();
    await this.profileMenuButton.click();

    await expect(this.changePasswordMenuItem).toBeVisible();
    await this.changePasswordMenuItem.click();
  }

  async changePassword(oldPassword: string, newPassword: string) {
    await this.oldPasswordInput.fill(oldPassword);
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(newPassword);

    await this.changeButton.click();
  }
  async verifyPasswordChanged() {
    await expect(this.successToast).toBeVisible({ timeout: 10000 });
    await expect(this.successToast).toHaveText(/password changed successfully/i);
  }
}

export class ChangePasswordV1Page extends ChangePasswordBasePage {}

export class ChangePasswordV2Page extends ChangePasswordBasePage {}

export function createChangePasswordPage(
  page: Page,
  version: DesktopUIVersion,
): ChangePasswordBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    ChangePasswordV1Page,
    ChangePasswordV2Page,
  );
}

export class ChangePasswordPage extends ChangePasswordV1Page {}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class LanguageSettingsBasePage {

  constructor(protected page: Page) {}

  // =============================
  // 🔹 Open Language Settings (English UI)
  // =============================
  async openLanguageSettings() {
    console.log('\n🔄 Opening language settings (English UI)...');

    await this.page.getByRole('button').filter({ hasText: /^$/ }).click();
    await this.page.getByRole('menuitem', { name: 'Select Language' }).click();
  }

  // =============================
  // 🔹 Open Language Settings (Spanish UI)
  // =============================
  async openLanguageSettingsSpanish() {
    console.log('\n🔄 Opening language settings (Spanish UI)...');

    await this.page.getByRole('button').filter({ hasText: /^$/ }).click();
    await this.page.getByRole('menuitem', { name: 'Seleccionar Idioma' }).click();
  }

  // =============================
  // 🔹 Change Language (English → Spanish)
  // =============================
  async changeLanguage(currentLabel: string, newLanguage: string, action: string) {

    console.log(`\n🌐 ${action}`);

    await this.page.getByRole('combobox', { name: currentLabel })
      .locator('svg')
      .click();
      

    await this.page.getByText(newLanguage).click();
    await this.page.getByRole('button', { name: 'Change' }).click();

    console.log(`✅ Language switched to ${newLanguage}`);
  }

  // =============================
  // 🔹 Change Language (Spanish → English)
  // =============================
 
async changeLanguageFromSpanish(currentOption: string, newOption: string, action: string) {
  console.log(`\n🌐 ${action}`);

 await this.page.locator('#mat-select-value-0').click();
  await this.page.getByRole('option', { name: newOption }).click();

await this.page.getByRole('button', { name: 'Cambiar' }).click();

  // 🔥 WAIT FOR ANGULAR FULL RENDER (CRITICAL)
  await this.page.waitForFunction(() => {
    const root = document.querySelector('app-root') as HTMLElement | null;
    return root && root.innerText.length > 100;
  }, { timeout: 120000 });

  // Ensure Spanish is gone
  await expect(this.page.getByText('Inicio')).toHaveCount(0);

 

  console.log('✅ Language reverted to English');
}
  

  // =============================
  // 🔹 Verify Spanish UI
  // =============================
  async verifySpanishUI(data: any) {

    console.log('\n🔎 Verifying Spanish UI...');

    await expect(this.page.getByRole('link', { name: data.home }))
      .toBeVisible({ timeout: 180000 });

    await expect(this.page.getByRole('link', { name: data.inPlay, exact: true }))
      .toBeVisible();

    await expect(this.page.locator('app-header')
      .getByRole('link', { name: data.sport }))
      .toBeVisible();

    await expect(this.page.getByText(data.exposure))
      .toBeVisible();

    console.log('✔ Spanish UI verified');
  }

  // =============================
  // 🔹 Verify Persistence
  // =============================
  async verifySpanishPersistence() {

    console.log('\n🔁 Verifying persistence...');

    await expect(this.page.getByRole('link', { name: 'Inicio' }))
      .toBeVisible({ timeout: 120000 });

    console.log('✔ Spanish persisted after refresh');
  }

  // =============================
  // 🔹 Verify English UI
  // =============================
  async verifyEnglishUI(data: any) {

    console.log('\n🔎 Verifying English UI restored...');

    await expect(this.page.getByRole('link', { name: data.home })).toBeVisible({ timeout: 120000 });
    await expect(this.page.getByRole('link', { name: data.myMarkets })).toBeVisible();
    await expect(this.page.getByText(data.exposure )).toBeVisible();

    await expect(this.page.getByText('Inicio')).toHaveCount(0);
    await expect(this.page.getByText('Exposición:')).toHaveCount(0);

    console.log('✔ English UI fully restored');
  }

}

export class LanguageSettingsV1Page extends LanguageSettingsBasePage {}

export class LanguageSettingsV2Page extends LanguageSettingsBasePage {
  override async openLanguageSettings() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "Select Language",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }

  override async openLanguageSettingsSpanish() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "Seleccionar Idioma",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
  }
}

export function createLanguageSettingsPage(
  page: Page,
  version: DesktopUIVersion,
): LanguageSettingsBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    LanguageSettingsV1Page,
    LanguageSettingsV2Page,
  );
}

export class LanguageSettingsPage extends LanguageSettingsV1Page {}

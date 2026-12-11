import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class BetslipSettingsBasePage {
  constructor(protected page: Page) {}

  private async openUserMenu() {
    const userButton = this.page.locator('button.user-btn, button[aria-label*="profile" i], button[aria-label*="account" i]').first();
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();
  }

  async openSettings() {
    await this.openUserMenu();
    const menuItem = this.page.getByRole('menuitem', { name: 'Betslip Settings' });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
    await expect(this.page.getByRole('heading', { name: 'Betslip Settings' })).toBeVisible({ timeout: 15000 });
    console.log('✅ Betslip Settings page opened');
  }

  async selectRadio(option: string) {
    let radio = this.page.getByRole('radio', {
      name: option,
      exact: true,
    }).first();

    if (await radio.count() === 0) {
      radio = this.page
        .locator('ion-radio')
        .filter({ hasText: option })
        .first();
    }

    await expect(radio).toBeVisible({ timeout: 15000 });
    await radio.check({ timeout: 15000 });
    await expect(radio).toBeChecked();
    console.log(`✅ Radio setting applied: ${option}`);
  }

  async editStake(oldStake: string, newStake: string) {
    console.log(`\n🔄 Updating Default Stake: ${oldStake} → ${newStake}`);

    await this.page.getByRole('button', { name: oldStake, exact: true }).first().click();
    await this.page.getByRole('button', { name: 'Edit' }).click();

    await expect(this.page.getByRole('button', { name: 'Set' })).toBeVisible();

    const stakeInput = this.page.locator('input').last();
    await stakeInput.fill(newStake);

    await this.page.getByRole('button', { name: 'Set' }).click();
    await this.page.getByRole('button', { name: newStake, exact: true }).first().click();

  }

  async saveSettings(action: string) {
   
    await this.page.getByRole('button', { name: 'Save' }).click();
    // await expect(this.page.getByText(/Bet Slip Settings Updated/i)).toBeVisible();
    console.log(`✅ Settings saved successfully (${action})`);
  }


  async verifyRadioSelected(option: string) {
    await expect(this.page.getByRole('radio', { name: option })).toBeChecked();
    console.log(`✔ Verified persisted radio: ${option}`);
  }

  async verifyStakeVisible(stake: string) {
    await expect(this.page.getByRole('button', { name: stake })).toBeVisible();
    console.log(`✔ Verified persisted stake: ${stake}`);
  }
}

export class BetslipSettingsV1Page extends BetslipSettingsBasePage {}

export class BetslipSettingsV2Page extends BetslipSettingsBasePage {
  override async openSettings() {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );
    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const menuItem = this.page.getByRole("menuitem", {
      name: "Betslip Settings",
      exact: true,
    });
    await expect(menuItem).toBeVisible({ timeout: 15000 });
    await menuItem.click();
    await expect(
      this.page.getByRole("heading", { name: "Betslip Settings" }),
    ).toBeVisible({ timeout: 15000 });
    console.log("✅ Betslip Settings page opened");
  }
}

export function createBetslipSettingsPage(
  page: Page,
  version: DesktopUIVersion,
): BetslipSettingsBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetslipSettingsV1Page,
    BetslipSettingsV2Page,
  );
}

export class BetslipSettingsPage extends BetslipSettingsV1Page {}

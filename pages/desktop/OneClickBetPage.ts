import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class OneClickBetBasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Opens Betslip Settings, enables One-Click Betting, selects the requested
   * quick stake when available, saves the settings, and returns the value that
   * was actually selected.
   */
  async enableOneClickBet(desiredStake = 100): Promise<number> {
    console.log('⚙️ Enabling One-Click Bet');

    await this.openBetslipSettings();

    const settingsForm = this.page.locator(
      'app-bet-slip form.slip-panel-content:visible',
    );

    await expect(settingsForm).toBeVisible({ timeout: 15000 });

    const oneClickRadio = settingsForm.getByRole('radio', {
      name: 'One-Click-Betting Betslip',
    });

    await expect(oneClickRadio).toBeVisible({ timeout: 10000 });

    if (!(await oneClickRadio.isChecked())) {
      await oneClickRadio.check();
    }

    const selectedStake = await this.selectQuickStake(
      settingsForm,
      desiredStake,
    );

    const saveButton = settingsForm.getByRole('button', {
      name: 'Save',
      exact: true,
    });

    await expect(saveButton).toBeEnabled({ timeout: 5000 });
    await saveButton.click();

    const updatedMessage = this.page.getByText(
      /Bet Slip Settings Updated/i,
    );

    await expect(updatedMessage).toBeVisible({ timeout: 15000 });

    console.log(
      `✅ One-Click Bet settings saved with quick stake: ${selectedStake}`,
    );

    return selectedStake;
  }

  protected async openBetslipSettings(): Promise<void> {
    const userButton = this.page
      .locator(
        'button.user-btn, ' +
          'button[aria-label*="profile" i], ' +
          'button[aria-label*="account" i], ' +
          '.v2-user-dropdown-wrapper button.user-text-dropdown-btn',
      )
      .first();

    await expect(userButton).toBeVisible({ timeout: 15000 });
    await userButton.click();

    const settingsItem = this.page.getByRole('menuitem', {
      name: 'Betslip Settings',
      exact: true,
    });

    await expect(settingsItem).toBeVisible({ timeout: 15000 });
    await settingsItem.click();
  }

  /**
   * Selects the requested quick stake. The supplied DOM contains 10, 20, 30,
   * 40, 50, 80, and 80, so 100 is unavailable. In that case the highest
   * available value not greater than the requested value is selected.
   */
  protected async selectQuickStake(
    settingsForm: Locator,
    desiredStake: number,
  ): Promise<number> {
    const stakeButtons = settingsForm.locator(
      '.stake-inputs button.stake-btn',
    );

    await expect(stakeButtons.first()).toBeVisible({ timeout: 10000 });

    const available: Array<{ value: number; button: Locator }> = [];
    const count = await stakeButtons.count();

    for (let index = 0; index < count; index++) {
      const button = stakeButtons.nth(index);
      const text = (await button.innerText()).trim();
      const value = Number(text.replace(/[^0-9.]/g, ''));

      if (Number.isFinite(value)) {
        available.push({ value, button });
      }
    }

    if (available.length === 0) {
      throw new Error(
        'No numeric quick-stake buttons were found in Betslip Settings.',
      );
    }

    const exactMatch = available.find(
      ({ value }) => value === desiredStake,
    );

    const lowerOrEqualMatches = available
      .filter(({ value }) => value <= desiredStake)
      .sort((a, b) => b.value - a.value);

    const selected =
      exactMatch ??
      lowerOrEqualMatches[0] ??
      available.sort((a, b) => a.value - b.value)[0];

    await selected.button.click();

    if (selected.value !== desiredStake) {
      console.log(
        `ℹ️ Quick stake ${desiredStake} is unavailable; ` +
          `selected ${selected.value} instead.`,
      );
    } else {
      console.log(`✅ Quick stake selected: ${selected.value}`);
    }

    return selected.value;
  }
}

export class OneClickBetV1Page extends OneClickBetBasePage {}

export class OneClickBetV2Page extends OneClickBetBasePage {}

export function createOneClickBetPage(
  page: Page,
  version: DesktopUIVersion,
): OneClickBetBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    OneClickBetV1Page,
    OneClickBetV2Page,
  );
}

export class OneClickBetPage extends OneClickBetV1Page {}

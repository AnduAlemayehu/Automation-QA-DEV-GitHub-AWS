import { Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileBetslipSettingsBasePage {
  constructor(protected readonly page: Page) {}

  
  /**
   * Version-specific.
   *
   * V1 and V2 have different menu-button locators.
   */
  abstract openSettings(): Promise<void>;

  // ==========================================
  // ACTIONS
  // ==========================================

  async setFlashMode(value: 'Enable' | 'Disable') {
    await this.page
      .getByRole('radio', { name: value })
      .click();
  }

  async setPersistence(value: 'Keep' | 'Cancel') {
  console.log(`🔎 Checking Persistence: ${value}`);

  console.log(`🔎 Page closed: ${this.page.isClosed()}`);
  console.log(`🔎 Current URL: ${this.page.url()}`);

  const group = this.page.locator(
    'ion-radio-group[formcontrolname="persistenceType"]'
  );

  console.log(`🔎 Persistence groups: ${await group.count()}`);

  if (await group.count() > 0) {
    console.log(
      `🔎 Persistence visible: ${await group.first().isVisible().catch(() => false)}`
    );
  }

  const radio = this.page.getByRole('radio', {
    name: value,
    exact: true,
  });

  let targetRadio = radio;
  let radioCount = await radio.count();

  console.log(`🔎 ${value} radio count: ${radioCount}`);

  if (radioCount > 0) {
    console.log(
      `🔎 ${value} visible: ${await radio.first().isVisible().catch(() => false)}`
    );
  }

  if (radioCount === 0) {
    const ionRadio = this.page
      .locator('ion-radio-group[formcontrolname="persistenceType"] ion-radio')
      .filter({ hasText: value })
      .first();

    radioCount = await ionRadio.count();
    console.log(`🔎 ${value} ion-radio fallback count: ${radioCount}`);

    if (radioCount > 0) {
      targetRadio = ionRadio;
    }
  }

  await expect(targetRadio).toBeVisible({
    timeout: 10000,
  });

  await targetRadio.click();
}

  async setAppearance(
    value: 'Traditional Betslip' |
      'One-Click-Betting Betslip'
  ) {
    await this.page
      .getByRole('radio', { name: value })
      .click();
  }

  async setStake(value: string) {
    const stakeButton = this.page.getByRole(
      'button',
      { name: value }
    );

    await expect(stakeButton).toBeVisible({
      timeout: 5000,
    });

    await stakeButton.click();
  }

  async save() {
    await this.page
      .getByRole('button', {
        name: 'SAVE',
      })
      .click();
  }

  async back() {
    await this.page
      .getByLabel('back', {
        exact: true,
      })
      .click();
  }

  async closeMenu() {
    await this.page
      .locator('div')
      .filter({
        hasText: /john|tech05|peter/i,
      })
      .nth(1)
      .getByRole('button')
      .click();
  }

  // ==========================================
  // VALIDATIONS
  // ==========================================

  async verifyFlashMode(
  expected: 'Enable' | 'Disable'
) {
  const radio = this.page.getByRole('radio', {
    name: expected,
  });

  await expect(radio).toBeVisible({
    timeout: 15000,
  });

  await expect(radio).toBeChecked({
    timeout: 10000,
  });
}


  async verifyPersistence(
    expected: 'Keep' | 'Cancel'
  ) {
    await expect(
      this.page.getByRole('radio', {
        name: expected,
      })
    ).toBeChecked({
      timeout: 5000,
    });
  }

  async verifyAppearance(
    expected:
      | 'Traditional Betslip'
      | 'One-Click-Betting Betslip'
  ) {
    await expect(
      this.page.getByRole('radio', {
        name: expected,
      })
    ).toBeChecked({
      timeout: 5000,
    });
  }

  async verifyStake(value: string) {
    const stakeButton = this.page.getByRole(
      'button',
      { name: value }
    );

    await expect(stakeButton).toHaveClass(
      /selected|active|ion-activated/
    );
  }

 
async verifySuccessMessage() {
  await expect(
    this.page.getByText('Update Successful!', { exact: true })
  ).toBeVisible({ timeout: 10000 });
}
}

export function createMobileBetslipSettingsPage(
  page: Page,
  version: MobileUIVersion,
): MobileBetslipSettingsBasePage {
  switch (version) {
    case "v1":
      return new MobileBetslipSettingsV1Page(page);

    case "v2":
      return new MobileBetslipSettingsV2Page(page);

    case "v3":
      return new MobileBetslipSettingsV2Page(page);

    default:
      throw new Error(`Unsupported Mobile UI version: ${version}`);
  }
}

export class MobileBetslipSettingsV1Page extends MobileBetslipSettingsBasePage {
  constructor(page: Page) {
    super(page);

    console.log("🎯 Betslip Settings POM initialized: V1");
  }

  override async openSettings(): Promise<void> {
    await this.page
      .getByRole("button", {
        name: "menu",
        exact: true,
      })
      .click();

    await this.page
      .getByText("Settings", {
        exact: true,
      })
      .click();

    await this.page
      .getByText("Bet Slip Settings", {
        exact: true,
      })
      .click();
  }
}

export class MobileBetslipSettingsV2Page extends MobileBetslipSettingsBasePage {
  constructor(page: Page) {
    super(page);

    console.log("🎯 Betslip Settings POM initialized: V2");
  }

  override async openSettings(): Promise<void> {
    await this.page.locator('ion-menu-button')
      .click();

    await this.page
      .getByText("Settings", {
        exact: true,
      })
      .click();

    await this.page
      .getByText("Bet Slip Settings", {
        exact: true,
      })
      .click();
  }
}

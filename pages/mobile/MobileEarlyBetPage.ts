import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export type BetData = {
  betId: string;
  description: string;
  type: string;
  odds: string;
  price: string;
  stake: string;
  profit: string;
  status: string;
};

export abstract class MobileEarlyBetBasePage {

  protected readonly page: Page;

  // ==============================
  // IN PLAY
  // ==============================

  protected readonly firstOdd: Locator;
  protected readonly stakeInput: Locator;
  protected readonly placeBetButton: Locator;
  protected readonly successToast: Locator;

  // ==============================
  // MY BETS
  // ==============================

  protected readonly firstBetRow: Locator;


  constructor(page: Page) {

    this.page = page;

    // ---------- In Play ----------

    this.firstOdd =
      page.getByRole('button').filter({
        hasText: /^[0-9.]+$/,
      }).first();

    this.stakeInput =
      page.getByPlaceholder('Stake');

    this.placeBetButton =
      page.getByRole('button', {
        name: 'Place Bet',
      });

    this.successToast =
      page.locator(
        'text=/success|matched|placed/i'
      );


    // ---------- My Bets ----------

    this.firstBetRow =
      page.locator(
        'table tbody tr'
      ).first();
  }


  // ==================================================
  // IN PLAY METHODS
  // ==================================================

  async getOddValue(): Promise<string> {
  console.log('🎯 Capturing selected odd...');

  const noEventsFound = await this.page
    .getByText('No events Found', { exact: true })
    .isVisible()
    .catch(() => false);

  if (noEventsFound) {
    console.log('ℹ️ No events found. Opening Soccer tab...');

    const soccerTab = this.page.getByLabel(
      'Soccer tab',
      { exact: true }
    );

    await expect(soccerTab).toBeVisible({
      timeout: 10000,
    });

    await soccerTab.click();

    console.log('⚽ Soccer tab clicked');

    await this.page.waitForTimeout(1000);
  }

  await expect(this.firstOdd).toBeVisible({
    timeout: 15000,
  });

  const odd = await this.firstOdd.innerText();

  console.log(`🎯 Selected Odd: ${odd.trim()}`);

  return odd.trim();
}

  async clickOdd(): Promise<void> {

    await this.firstOdd.click();
  }


  async placeBet(
    stake: string
  ): Promise<void> {

    await this.stakeInput.fill(stake);
    await ensureMinimumStake(this.page, Number(stake));

    await this.placeBetButton.click();
  }


  async waitForSuccess(): Promise<void> {

    await expect(
      this.successToast.first()
    ).toBeVisible({
      timeout: 10000,
    });
  }


  // ==================================================
  // MY BETS METHODS
  // ==================================================

  async openMyBets(): Promise<void> {

    await this.page
      .getByText('My Bets')
      .click();
  }


  async verifyBetRowVisible(): Promise<void> {

    await expect(
      this.firstBetRow
    ).toBeVisible({
      timeout: 10000,
    });
  }


  async getLatestBetData(): Promise<BetData> {

    const row =
      this.firstBetRow;


    const betId =
      await row
        .locator('td')
        .nth(0)
        .innerText();


    const description =
      await row
        .locator('td')
        .nth(2)
        .innerText();


    const type =
      await row
        .locator('td')
        .nth(3)
        .innerText();


    const odds =
      await row
        .locator('td')
        .nth(5)
        .innerText();


    const price =
      await row
        .locator('td')
        .nth(6)
        .innerText();


    const stake =
      await row
        .locator('td')
        .nth(7)
        .innerText();


    const profit =
      await row
        .locator('td')
        .nth(8)
        .innerText();


    const status =
      await row
        .locator('td')
        .nth(9)
        .innerText();


    return {
      betId: betId.trim(),
      description: description.trim(),
      type: type.trim(),
      odds: odds.trim(),
      price: price.trim(),
      stake: stake.trim(),
      profit: profit.trim(),
      status: status.trim(),
    };
  }
}

export function createMobileEarlyBetPage(
  page: Page,
  version: MobileUIVersion,
): MobileEarlyBetBasePage {

  switch (version) {

    case 'v1':
      return new MobileEarlyBetV1Page(page);

    case 'v2':
      return new MobileEarlyBetV2Page(page);

    case 'v3':
      return new MobileEarlyBetV3Page(page);

    default:
      throw new Error(
        `❌ Unsupported Mobile UI version: ${version}`
      );
  }
}

export class MobileEarlyBetV1Page
  extends MobileEarlyBetBasePage {

  constructor(page: Page) {

    super(page);

    console.log(
      '🎯 Early Bet POM initialized: V1'
    );
  }
}

export class MobileEarlyBetV2Page
  extends MobileEarlyBetBasePage {

  constructor(page: Page) {
    super(page);

    console.log(
      '🎯 Early Bet POM initialized: V2'
    );
  }


  // ==========================================
  // V2: PLACE BET
  // ==========================================

  override async placeBet(
    stake: string
  ): Promise<void> {

    await this.stakeInput.fill(stake);
    await ensureMinimumStake(this.page, Number(stake));

    await this.page
      .locator('button[type="submit"].is-place')
      .click();
  }


  // ==========================================
  // V2: OPEN MY BETS
  // ==========================================

  override async openMyBets(): Promise<void> {

    const myBetsTab = this.page.locator('#tab-button-my-bets');

    await expect(myBetsTab).toBeVisible({
      timeout: 10000,
    });

    await myBetsTab.click();
  }
}

export class MobileEarlyBetV3Page
  extends MobileEarlyBetBasePage {

  constructor(page: Page) {

    super(page);

    console.log(
      '🎯 Early Bet POM initialized: V3'
    );
  }
}

import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type BettingResult =
  | { status: 'placed'; startedAt: number }
  | { status: 'risk-limit'; notification: string }
  | { status: 'unavailable'; reason: string }
  | {
      status: 'expected-edge-case';
      notification: string;
      requestedStake: number;
      minimumStake: number;
    };

export abstract class BettingBasePage {
  protected successfulPlacementPattern = /Placement\s+Successful/i;
  protected eventRows: Locator;
  protected betslip: Locator;
  protected stakeInput: Locator;
  protected placeBetBtn: Locator;
  protected backOdds = 'td.odd-cell[side="back"] .value-price';
  protected eventName = '.e-name';

  constructor(protected page: Page) {
    this.eventRows = page.locator(
      'tbody tr:not(.ghost-row):has(.e-name)',
    );
    this.betslip = page.locator('.open-bets-wrapper');
    this.stakeInput = this.betslip
      .locator('input[type="text"]:visible')
      .last();
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });
  }

  protected handlesV2SetupValidation(): boolean {
    return false;
  }

  protected parseMoney(text: string): number {
    const normalized = text
      .replace(/,/g, '')
      .match(/-?\d+(?:\.\d+)?/);

    return normalized ? Number(normalized[0]) : Number.NaN;
  }

  protected async getPlacementValidationText(): Promise<string> {
    const messages = await this.page
      .locator(
        'form#placementForm:visible .compact-validation-bar:visible, ' +
          'form#placementForm:visible .invalid-odd:visible',
      )
      .allTextContents()
      .catch(() => [] as string[]);

    return messages.join(' ').replace(/\s+/g, ' ').trim();
  }

  protected async getExpectedSetupEdgeCase(
    requestedStake: number,
  ): Promise<
    Extract<BettingResult, { status: 'expected-edge-case' }> | null
  > {
    if (!this.handlesV2SetupValidation()) {
      return null;
    }

    const validation = await this.getPlacementValidationText();
    const match = validation.match(
      /stake\s+must\s+be\s+at\s+least\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i,
    );

    const minimumStake = match
      ? Number(match[1].replace(/,/g, ''))
      : 0;

    if (
      (Number.isFinite(minimumStake) && minimumStake > requestedStake) ||
      /insufficient\s+balance/i.test(validation)
    ) {
      const notification =
        `EXPECTED_EDGE_CASE: ${
          validation || 'Wallet-update bet setup rejected the stake'
        }`;

      console.warn(`⚠️ ${notification}`);

      return {
        status: 'expected-edge-case',
        notification,
        requestedStake,
        minimumStake: Number.isFinite(minimumStake)
          ? minimumStake
          : 0,
      };
    }

    return null;
  }

  async waitForWalletLoad(): Promise<void> {
    await this.page.waitForSelector('.balance-val', {
      timeout: 10000,
    });
    await this.page.waitForSelector('.exposure-val', {
      timeout: 10000,
    });
  }

  async getWalletValues(): Promise<{
    balance: number;
    exposure: number;
    available: number;
  }> {
    return {
      balance: this.parseMoney(
        await this.page.locator('.balance-val').innerText(),
      ),
      exposure: this.parseMoney(
        await this.page.locator('.exposure-val').first().innerText(),
      ),
      available: this.parseMoney(
        await this.page.locator('.exposure-val').nth(1).innerText(),
      ),
    };
  }

  async waitForWalletUpdate(before: {
    exposure: number;
    available: number;
  }): Promise<void> {
    await expect
      .poll(
        async () => {
          const wallet = await this.getWalletValues();
          return {
            exposure: wallet.exposure,
            available: wallet.available,
          };
        },
        {
          timeout: 10000,
          intervals: [1000, 2000],
        },
      )
      .not.toEqual(before);
  }

  protected async visibleRowsWithNames(): Promise<{
    row: Locator;
    name: string;
  }[]> {
    const rows = this.page.locator(
      'tbody tr:not(.ghost-row):has(.e-name)',
    );
    const result: { row: Locator; name: string }[] = [];

    for (let index = 0; index < (await rows.count()); index++) {
      const row = rows.nth(index);
      const nameLocator = row.locator(this.eventName).first();

      if (!(await nameLocator.isVisible().catch(() => false))) {
        continue;
      }

      const name = (await nameLocator.textContent())?.trim() ?? '';
      if (name) {
        result.push({ row, name });
      }
    }

    return result;
  }

  protected async isSuspended(row: Locator): Promise<boolean> {
    const overlay = row.locator('app-overlay .content');
    const text = (
      (await overlay.first().textContent().catch(() => '')) ?? ''
    ).toLowerCase();
    return /closed|suspended/.test(text);
  }

  protected async placeFromRow(
    row: Locator,
    stake: number,
  ): Promise<BettingResult | null> {
    if (await this.isSuspended(row)) return null;

    const odds = row.locator(this.backOdds);

    for (let index = 0; index < (await odds.count()); index++) {
      const oddCell = odds.nth(index);
      const oddText = (await oddCell.textContent())?.trim() ?? '';
      const odd = this.parseMoney(oddText);

      if (
        !oddText ||
        oddText === '-' ||
        !Number.isFinite(odd) ||
        odd <= 1
      ) {
        continue;
      }

      try {
        await oddCell.scrollIntoViewIfNeeded();
        await oddCell.click({
          trial: true,
          timeout: 3000,
        });
        await oddCell.click({
          force: this.handlesV2SetupValidation(),
        });
      } catch {
        console.log(`⚠️ Skipping blocked odd: ${oddText}`);
        continue;
      }

      const stakeInput = this.betslip.locator(
        'input[formcontrolname="stake"]:visible, ' +
          'input[type="text"]:visible',
      ).last();

      if (!(await stakeInput.isEnabled().catch(() => false))) {
        console.log(`⚠️ Stake input disabled for odd ${oddText}`);
        continue;
      }

      await stakeInput.fill(String(stake));
      await expect(stakeInput).toHaveValue(String(stake));

      const expectedEdgeCase =
        await this.getExpectedSetupEdgeCase(stake);
      if (expectedEdgeCase) {
        return expectedEdgeCase;
      }

      const startedAt = Date.now();

      try {
        await expect(this.placeBetBtn).toBeEnabled({
          timeout: 10000,
        });
      } catch (error) {
        if (this.handlesV2SetupValidation()) {
          const validation =
            await this.getPlacementValidationText();

          return {
            status: 'expected-edge-case',
            notification:
              'EXPECTED_EDGE_CASE: Submit remained disabled for stake ' +
              `${stake}${validation ? ` (${validation})` : ''}`,
            requestedStake: stake,
            minimumStake: 0,
          };
        }

        throw error;
      }

      await this.placeBetBtn.click();

      const notification = this.page
        .locator('.hot-toast-bar-base')
        .last();
      const visible = await notification
        .waitFor({ state: 'visible', timeout: 15000 })
        .then(() => true)
        .catch(() => false);

      if (!visible) {
        return {
          status: 'unavailable',
          reason: 'No placement notification was rendered',
        };
      }

      const text = (await notification.innerText()).trim();

      if (/Risk Percent > 100/i.test(text)) {
        return {
          status: 'risk-limit',
          notification: text,
        };
      }

      if (!this.successfulPlacementPattern.test(text)) {
        console.log(`⚠️ Placement response: ${text}`);
        return {
          status: 'unavailable',
          reason: `Unexpected placement response: ${text}`,
        };
      }

      return { status: 'placed', startedAt };
    }

    return null;
  }

  async placeSingleBet(stake = 100): Promise<BettingResult> {
    await expect(this.eventRows.first()).toBeVisible({
      timeout: 15000,
    });

    const rows = await this.visibleRowsWithNames();
    console.log(`✅ Valid visible events found: ${rows.length}`);

    for (const { row, name } of rows) {
      console.log(`🎯 Trying event: ${name}`);
      const result = await this.placeFromRow(row, stake);

      if (result) return result;
    }

    return {
      status: 'unavailable',
      reason: 'No visible event with a usable active odd was available',
    };
  }
}

export class BettingV1Page extends BettingBasePage {}

export class BettingV2Page extends BettingBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.successfulPlacementPattern =
      /Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully/i;
    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );
    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  private async readHeaderAmount(label: string): Promise<number> {
    const header = this.page
      .getByText(label, { exact: true })
      .first()
      .locator('..');

    await expect(header).toBeVisible({
      timeout: 15000,
    });

    const deadline = Date.now() + 10000;

    while (Date.now() < deadline) {
      const value = this.parseMoney(await header.innerText());
      if (Number.isFinite(value)) return value;
      await this.page.waitForTimeout(250);
    }

    return Number.NaN;
  }

  override async waitForWalletLoad(): Promise<void> {
    await expect(
      this.page.getByText('Balance:', { exact: true }).first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.getByText('Exposure:', { exact: true }).first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.getByText('Avl. to bet:', { exact: true }).first(),
    ).toBeVisible({ timeout: 15000 });
  }

  override async getWalletValues() {
    return {
      balance: await this.readHeaderAmount('Balance:'),
      exposure: await this.readHeaderAmount('Exposure:'),
      available: await this.readHeaderAmount('Avl. to bet:'),
    };
  }
}

export function createBettingPage(
  page: Page,
  version: DesktopUIVersion,
): BettingBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BettingV1Page,
    BettingV2Page,
  );
}

export class BettingPage extends BettingV1Page {}

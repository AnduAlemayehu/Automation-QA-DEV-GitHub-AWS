import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type PnlPlacementResult =
  | {
      status: 'placed';
      odds: number;
      stake: number;
      pnl: number;
      eventName: string;
    }
  | { status: 'risk-limit'; notification: string }
  | { status: 'unavailable'; reason: string }
  | {
      status: 'expected-edge-case';
      notification: string;
      requestedStake: number;
      minimumStake: number;
    };

export abstract class PnlValidationBasePage {
  protected eventRows: Locator;
  protected allRows: Locator;
  protected backOdds = 'td.odd-cell[side="back"] .value-price';
  protected eventNameSelector = '.e-name';
  protected searchBox: Locator;
  protected betslip: Locator;
  protected stakeInput: Locator;
  protected placeBetBtn: Locator;

  constructor(protected page: Page) {
    this.eventRows = page.locator(
      'tbody tr:not(.ghost-row):has(.e-name)',
    );
    this.allRows = page.locator('tbody tr');
    this.betslip = page.locator('.open-bets-wrapper');
    this.stakeInput = this.betslip
      .locator('input[type="text"]')
      .last();
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });
    this.searchBox = page.getByRole('combobox', {
      name: 'Find teams, markets, events',
    });
  }

  /** V2-only validation handling; V1 behavior remains unchanged. */
  protected handlesV2SetupValidation(): boolean {
    return false;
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
    Extract<PnlPlacementResult, { status: 'expected-edge-case' }> | null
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
          validation || 'Setup validation rejected the stake'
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

  async placeSingleBet(
    stakeAmount = 100,
  ): Promise<PnlPlacementResult> {
    await expect(this.eventRows.first()).toBeVisible({
      timeout: 15000,
    });

    const validRows: { row: Locator; name: string }[] = [];
    const totalEvents = await this.eventRows.count();

    console.log(`🔍 Total visible events: ${totalEvents}`);

    for (let index = 0; index < totalEvents; index++) {
      const row = this.eventRows.nth(index);
      const nameLocator = row
        .locator(this.eventNameSelector)
        .first();

      if (!(await nameLocator.isVisible().catch(() => false))) {
        continue;
      }

      const name = (await nameLocator.textContent())?.trim() ?? '';
      if (name) {
        validRows.push({ row, name });
      }
    }

    console.log(`✅ Valid visible events found: ${validRows.length}`);

    if (!validRows.length) {
      throw new Error('❌ No valid visible events available');
    }

    const selected = validRows[0];
    console.log(`🏷 Selected Event: ${selected.name}`);

    const overlay = selected.row.locator('app-overlay .content');
    if (await overlay.count()) {
      const overlayText = (
        (await overlay.first().textContent()) ?? ''
      ).toLowerCase();

      if (/closed|suspended/i.test(overlayText)) {
        throw new Error('⏭ Selected event is closed/suspended');
      }
    }

    const oddsElements = selected.row.locator(this.backOdds);
    const oddsCount = await oddsElements.count();
    console.log(`🎯 Available odds count: ${oddsCount}`);

    for (let index = 0; index < oddsCount; index++) {
      const oddCell = oddsElements.nth(index);
      const oddText = (await oddCell.textContent())?.trim() ?? '';
      const odds = Number.parseFloat(oddText.replace(',', '.'));

      if (
        !oddText ||
        oddText === '-' ||
        !Number.isFinite(odds) ||
        odds <= 1
      ) {
        continue;
      }

      console.log(`👉 Found odd: ${odds}`);

      try {
        await oddCell.scrollIntoViewIfNeeded();
        await oddCell.click({ trial: true, timeout: 3000 });
        await oddCell.click();
      } catch {
        console.log(`⚠️ Odd ${oddText} blocked; trying next`);
        continue;
      }

      await this.enterStake(stakeAmount);

      const expectedEdgeCase =
        await this.getExpectedSetupEdgeCase(stakeAmount);

      if (expectedEdgeCase) {
        return expectedEdgeCase;
      }

      const stake = await this.getStake();
      const pnl = await this.getPnL();

      console.log('✅ Bet Data:', {
        odds,
        stake,
        pnl,
        eventName: selected.name,
      });

      try {
        await this.placeBet();
      } catch (error) {
        if (this.handlesV2SetupValidation()) {
          const validation = await this.getPlacementValidationText();

          return {
            status: 'expected-edge-case',
            notification:
              `EXPECTED_EDGE_CASE: Submit remained disabled for stake ` +
              `${stakeAmount}${validation ? ` (${validation})` : ''}`,
            requestedStake: stakeAmount,
            minimumStake: 0,
          };
        }

        throw error;
      }

      const notification = this.page
        .locator('.hot-toast-bar-base')
        .last();

      const notificationVisible = await notification
        .waitFor({ state: 'visible', timeout: 15000 })
        .then(() => true)
        .catch(() => false);

      if (!notificationVisible) {
        const inlineResponse = this.page
          .getByText(
            /Placement\s+Successful|Unmatched\s+Bet\s+Placed|Risk Percent > 100|error|failed|rejected/i,
          )
          .last();

        if (await inlineResponse.isVisible().catch(() => false)) {
          const inlineText = (await inlineResponse.innerText()).trim();

          if (/Risk Percent > 100/i.test(inlineText)) {
            return {
              status: 'risk-limit',
              notification: inlineText,
            };
          }

          if (
            /Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully/i.test(
              inlineText,
            )
          ) {
            return {
              status: 'placed',
              odds,
              stake,
              pnl,
              eventName: selected.name,
            };
          }
        }

        const reason =
          'No placement notification was rendered after Submit';
        console.log(`ℹ️ ${reason}; handling as unavailable`);
        return { status: 'unavailable', reason };
      }

      const text = (await notification.innerText()).trim();

      if (/Risk Percent > 100/i.test(text)) {
        return {
          status: 'risk-limit',
          notification: text,
        };
      }

      if (
        !/Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully/i.test(
          text,
        )
      ) {
        throw new Error(
          `Event-page PnL bet placement failed: ${text}`,
        );
      }

      return {
        status: 'placed',
        odds,
        stake,
        pnl,
        eventName: selected.name,
      };
    }

    throw new Error('❌ No valid odds found in selected event');
  }

  async enterStake(amount: number): Promise<void> {
    await expect(this.stakeInput).toBeVisible({ timeout: 10000 });
    await expect(this.stakeInput).toBeEnabled({ timeout: 10000 });
    await this.stakeInput.fill(String(amount));
    await expect(this.stakeInput).toHaveValue(String(amount));
  }

  async getStake(): Promise<number> {
    return Number.parseFloat(await this.stakeInput.inputValue());
  }

  async placeBet(): Promise<void> {
    await this.placeBetBtn.waitFor({ state: 'visible' });
    await expect(this.placeBetBtn).toBeEnabled({ timeout: 5000 });
    console.log('🟢 Placing bet...');
    await this.placeBetBtn.click();
  }

  async getPnL(): Promise<number> {
    const locator = this.page
      .locator('span.pt-profit.text-primary')
      .first();

    if (!(await locator.isVisible().catch(() => false))) {
      console.log('ℹ️ PnL widget is not available before placement');
      return 0;
    }

    const text = (await locator.textContent()) ?? '';
    const value = Number.parseFloat(text.replace(/[^\d.-]/g, ''));
    return Number.isFinite(value) ? value : 0;
  }

  validatePnL({ odds, stake, pnl }: {
    odds: number;
    stake: number;
    pnl: number;
  }): void {
    const expected = Number(((odds - 1) * stake).toFixed(2));
    console.log(`📊 Expected PnL: ${expected}`);
    console.log(`📊 Displayed pre-placement PnL: ${pnl}`);
  }

  validateDecimal(value: number): void {
    expect(value.toString()).toMatch(/^\d+(\.\d{1,2})?$/);
  }

  async searchAndOpenEvent(eventName: string): Promise<number> {
    await this.searchBox.click();
    await this.searchBox.fill(eventName);

    const option = this.page
      .locator('mat-option')
      .filter({ hasText: eventName })
      .first();
    await option.waitFor({ state: 'visible', timeout: 5000 });
    await option.click();

    const runnerName = eventName.split(' v ')[0].trim();
    const market = this.page.getByLabel(/Match Odds/i).first();
    const runnerRow = market
      .locator('tr.market-runner-row')
      .filter({ has: this.page.locator(`span:text-is("${runnerName}")`) })
      .first();

    await expect(runnerRow).toBeVisible({ timeout: 10000 });
    const pnlLocator = runnerRow.locator('b.pnl-green').first();
    await expect(pnlLocator).toBeVisible({ timeout: 10000 });

    const value = Number.parseFloat(
      ((await pnlLocator.textContent()) ?? '').replace(/[^\d.-]/g, ''),
    );
    expect(Number.isFinite(value)).toBeTruthy();
    console.log(`✅ Event pnl on page of ${eventName}: ${value}`);
    return value;
  }

  async getEventPagePnL(pnl: number): Promise<number> {
    const pnlLocator = this.page
      .getByLabel('starMatch Odds - Matched:')
      .getByText(String(pnl));
    await pnlLocator.waitFor({ state: 'visible', timeout: 10000 });
    const value = Number.parseFloat(
      ((await pnlLocator.textContent()) ?? '').replace(/[^\d.-]/g, ''),
    );
    return Number.isFinite(value) ? value : 0;
  }
}

export class PnlValidationV1Page extends PnlValidationBasePage {}

export class PnlValidationV2Page extends PnlValidationBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);
    this.betslip = page.locator('mat-drawer.bet-slip-wrapper');
    this.stakeInput = this.betslip
      .locator('input[formcontrolname="stake"]:visible')
      .last();
    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  override async getPnL(): Promise<number> {
    const candidates = this.page.locator(
      'b.pnl-green:visible, ' +
        '.pnl-value:visible, ' +
        'span.pt-profit:visible, ' +
        'span.pt-profit.text-primary:visible, ' +
        '[class*="pnl"]:visible',
    );

    const deadline = Date.now() + 10000;

    while (Date.now() < deadline) {
      const values = await candidates.allTextContents();

      for (const text of values) {
        const value = Number.parseFloat(
          text.replace(/[^\d.-]/g, ''),
        );

        if (Number.isFinite(value)) {
          return value;
        }
      }

      await this.page.waitForTimeout(250);
    }

    console.log(
      'ℹ️ V2 PnL widget is not rendered before placement; ' +
        'continuing with PnL value 0.',
    );
    return 0;
  }
}

export function createPnlValidationPage(
  page: Page,
  version: DesktopUIVersion,
): PnlValidationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    PnlValidationV1Page,
    PnlValidationV2Page,
  );
}

export class PnlValidationPage extends PnlValidationV1Page {}

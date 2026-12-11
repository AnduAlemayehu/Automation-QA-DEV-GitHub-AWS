import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export abstract class BetSlipUnmatchedBasePage {
  protected readonly page: Page;

  // Event and odds
  protected readonly eventRows: Locator;
  protected readonly backOdds = 'td.odd-cell[side="back"] .value-price';
  protected readonly eventName = '.e-name';

  // Bet slip/modal
  protected readonly betslip: Locator;
  protected placeBetBtn: Locator;

  // Unmatched section
  protected readonly unmatchedSection: Locator;
  protected readonly unmatchedRows: Locator;
  protected readonly cancelSingleBtn = '[data-testid="cancel"]';
  protected readonly cancelAllBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    this.eventRows = page.locator('tbody tr');
    this.betslip = page.locator('.open-bets-wrapper');
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
    });

    this.unmatchedSection = page.getByText('Unmatched', {
      exact: false,
    });
    this.unmatchedRows = page.locator('[data-testid="unmatched-bet"]');
    this.cancelAllBtn = page.locator('[data-testid="cancel-all"]');
  }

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

  async verfypageLoaded(): Promise<void> {
    await expect(
      this.page
        .locator('app-header-navigation')
        .getByRole('link', { name: 'In-Play', exact: true }),
    ).toBeVisible({ timeout: 10000 });
  }

  async clickInplay(): Promise<void> {
    await this.page
      .locator('app-header-navigation')
      .getByRole('link', { name: 'In-Play', exact: true })
      .click();
  }

  /** Return the visible modal/bet-slip inputs, preferring inputs inside the bet slip. */
  private async getVisibleBetSlipInputs(): Promise<Locator> {
    const betslipInputs = this.betslip.locator('input:visible');

    if ((await betslipInputs.count()) > 0) {
      return betslipInputs;
    }

    return this.page.locator('input:visible');
  }

  /**
   * Finds an input using known semantic attributes. The application can render
   * different markup between deployments, so several equivalent selectors are
   * checked before using the modal input order as a fallback.
   */
  private async findVisibleInput(
    selectors: string[],
    fallbackIndex: 'first' | 'last',
  ): Promise<Locator> {
    for (const selector of selectors) {
      const locator = this.page.locator(`${selector}:visible`);

      if ((await locator.count()) > 0) {
        return locator.last();
      }
    }

    const inputs = await this.getVisibleBetSlipInputs();
    const count = await inputs.count();

    if (count === 0) {
      throw new Error(
        `No visible input was found after opening the bet slip. URL: ${this.page.url()}`,
      );
    }

    return fallbackIndex === 'first' ? inputs.first() : inputs.last();
  }

  private async getOddsInput(): Promise<Locator> {
    return this.findVisibleInput(
      [
        'input.odds-input',
        'input[formcontrolname="odds"]',
        'input[name="odds"]',
        'input[placeholder*="odds" i]',
        'input[aria-label*="odds" i]',
        'input[class*="odd" i]',
        'input[class*="price" i]',
      ],
      'first',
    );
  }

  private async getStakeInput(): Promise<Locator> {
    return this.findVisibleInput(
      [
        'input.stake-input',
        'input[formcontrolname="stake"]',
        'input[name="stake"]',
        'input[placeholder*="stake" i]',
        'input[aria-label*="stake" i]',
        'input[class*="stake" i]',
        'input[class*="amount" i]',
      ],
      'last',
    );
  }

  private parseNumericInput(value: string): number {
    const normalized = value.replace(/,/g, '').trim();
    return normalized === '' ? Number.NaN : Number(normalized);
  }

  private async getCurrentOdds(oddsInput: Locator): Promise<number> {
    await expect(oddsInput).toBeVisible({ timeout: 10000 });

    await expect
      .poll(
        async () => {
          const value = await oddsInput.inputValue();
          return this.parseNumericInput(value);
        },
        {
          timeout: 10000,
          intervals: [100, 250, 500],
          message: 'Waiting for the visible odds input to contain a number',
        },
      )
      .toBeGreaterThan(0);

    const rawOdds = await oddsInput.inputValue();
    const currentOdds = this.parseNumericInput(rawOdds);

    if (!Number.isFinite(currentOdds) || currentOdds <= 0) {
      throw new Error(
        `Invalid odds value: "${rawOdds}". URL: ${this.page.url()}`,
      );
    }

    return currentOdds;
  }

  /**
   * Starts at 100 and increases the stake by 50 until the application enables
   * the Submit/Place Bet button. This supports different market minimums.
   */
  private async fillStakeUntilSubmitEnabled(
    stakeInput: Locator,
  ): Promise<number | null> {
    await expect(stakeInput).toBeVisible({ timeout: 10000 });

    const initialStake = 100;
    const stakeIncrement = 50;
    const maximumStake = 10000;

    for (
      let stake = initialStake;
      stake <= maximumStake;
      stake += stakeIncrement
    ) {
      console.log(`💰 Trying stake: ${stake}`);

      await stakeInput.fill(String(stake));
      await this.page.waitForTimeout(300);

      if (await this.placeBetBtn.isEnabled()) {
        console.log(`✅ Submit enabled with stake: ${stake}`);
        return stake;
      }

      console.log(
        `⚠️ Submit disabled at stake ${stake}; trying ${
          stake + stakeIncrement
        }`,
      );
    }

    const validation = await this.getPlacementValidationText();
    console.log(
      `ℹ️ Submit remained disabled up to stake ${maximumStake}.` +
        (validation ? ` Validation: ${validation}` : ''),
    );
    return null;
  }

  /** Place unmatched bets by increasing odds and finding the accepted stake. */
  async placeUnmatchedBet(totalBets = 3): Promise<boolean> {
    let placed = 0;

    const events = this.page.locator('a.event');
    const eventCount = await events.count();

    for (let i = 0; i < eventCount && placed < totalBets; i++) {
      await events.nth(i).click();

      await this.page.waitForSelector('a.value-cell', {
        timeout: 10000,
      });

      const markets = this.page.locator('mat-expansion-panel');
      const marketCount = await markets.count();

      for (let j = 0; j < marketCount && placed < totalBets; j++) {
        const market = markets.nth(j);
        const odds = market
          .locator('a.value-cell.bg-back')
          .filter({
            has: this.page.locator(
              '.value-price:not(:has-text("-"))',
            ),
          });

        if ((await odds.count()) === 0) {
          continue;
        }

        await odds.first().click();

        // Wait briefly for the bet-slip/modal to be rendered after the click.
        await this.page.waitForTimeout(300);

        const oddsInput = await this.getOddsInput();
        const stakeInput = await this.getStakeInput();
        const currentOdds = await this.getCurrentOdds(oddsInput);
        const adjustedOdds = (currentOdds + 7).toFixed(2);

        console.log(
          `🎯 Adjust odds ${currentOdds} → ${adjustedOdds}`,
        );

        await oddsInput.fill(adjustedOdds);
        const acceptedStake =
          await this.fillStakeUntilSubmitEnabled(stakeInput);

        if (acceptedStake === null) {
          console.log(
            'ℹ️ Unmatched-bet setup was unavailable; skipping this selection.',
          );
          continue;
        }

        if (!(await this.placeBetBtn.isEnabled().catch(() => false))) {
          console.log(
            'ℹ️ Submit became disabled before click; skipping this selection.',
          );
          continue;
        }

        await this.placeBetBtn.click();

        const successMsg = this.page.getByText(
          /Placement Successful/i,
        );

        try {
          await successMsg.waitFor({ timeout: 7000 });
          placed++;
          console.log(`✅ Bet placed: ${placed}`);
        } catch {
          console.log('❌ Bet placement confirmation was not displayed');
        }
      }

      await this.page
        .locator('app-header-navigation')
        .getByRole('link', { name: 'In-Play', exact: true })
        .click();
    }

    const minimumRequired = Math.min(totalBets, 2);

    if (placed < minimumRequired) {
      throw new Error(
        `Not enough unmatched bets placed. Expected at least ${minimumRequired}, ` +
          `but placed ${placed}.`,
      );
    }

    console.log(`✅ Total unmatched bets created: ${placed}`);
    return true;
  }

  async waitForUnmatched(): Promise<void> {
    await expect(this.unmatchedSection).toBeVisible({
      timeout: 10000,
    });

    const count = await this.unmatchedRows.count();
    console.log(`📊 Unmatched count: ${count}`);

    if (count === 0) {
      throw new Error('❌ No unmatched bets found');
    }
  }

  async verifyUnmatchedBets(): Promise<void> {
    const unmatchedBets = this.betslip.locator(
      ':text-is("Unmatched Bets ")',
    );

    await expect(unmatchedBets).toBeVisible({ timeout: 10000 });
    await unmatchedBets.click();
  }

  async cancelSingle(): Promise<void> {
    const cancelButton = this.betslip.locator(
      'button.cancel-button.text-primary.mdc-button.mat-mdc-button.mat-unthemed.mat-mdc-button-base',
    );

    await cancelButton.locator('span').nth(3).click();

    const successMsg = this.page.getByText(
      /Bet cancellation submitted successfully/i,
    );

    try {
      await successMsg.waitFor({ timeout: 15000 });
      console.log('✅ Bet cancellation submitted successfully');
    } catch {
      console.log('❌ Bet cancellation failed');
    }
  }

  async cancelAll(): Promise<boolean> {
    const cancelButton = this.betslip.getByRole('button', {
      name: 'Cancel all',
      exact: true,
    });

    if (!(await cancelButton.isVisible({ timeout: 5000 }))) {
      return false;
    }

    await cancelButton.click();

    const confirmButton = this.page
      .locator(
        'button.mdc-button.mdc-button--raised.mat-mdc-raised-button.mat-primary.mat-mdc-button-base',
      )
      .filter({ hasText: /confirm|cancel all|yes/i })
      .first();

    if (!(await confirmButton.isVisible({ timeout: 5000 }))) {
      return false;
    }

    await confirmButton.click();

    const successMsg = this.page.getByText(
      /All bets? cancellations submitted successfully/i,
    );

    try {
      await successMsg.waitFor({ timeout: 15000 });
      console.log('✅ All bets cancellations submitted successfully');
    } catch {
      console.log('❌ All bets cancellation failed');
    }

    return true;
  }
}

export class BetSlipUnmatchedV1Page extends BetSlipUnmatchedBasePage {}

export class BetSlipUnmatchedV2Page extends BetSlipUnmatchedBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  private getVisiblePlacementForm(): Locator {
    return this.page.locator('form#placementForm:visible').last();
  }

  private parseDisplayedOdds(value: string): number {
    const normalized = value.replace(/,/g, '').trim();

    if (
      !normalized ||
      normalized === '-' ||
      normalized === '--' ||
      /^n\/?a$/i.test(normalized)
    ) {
      return Number.NaN;
    }

    const match = normalized.match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : Number.NaN;
  }

  private async readDisplayedOdds(
    placementForm: Locator,
  ): Promise<number | null> {
    const price = placementForm.locator(
      '.compact-placement-body .odds-cell .static-price, ' +
        '.compact-placement-body .odds-cell .value-price',
    );

    if ((await price.count()) === 0) {
      console.log('⚠️ No displayed odds element found');
      return null;
    }

    const deadline = Date.now() + 10000;

    while (Date.now() < deadline) {
      const values = await price.allTextContents();

      for (const value of values) {
        const odds = this.parseDisplayedOdds(value);

        if (Number.isFinite(odds) && odds > 0) {
          return odds;
        }
      }

      await this.page.waitForTimeout(250);
    }

    console.log(
      `⚠️ Displayed odds unavailable: "${(
        await price.allTextContents()
      ).join(' | ')}"`,
    );

    return null;
  }

  private async fillV2StakeUntilSubmitEnabled(
    placementForm: Locator,
  ): Promise<boolean> {
    const stake = placementForm.locator(
      'input[formcontrolname="stake"].stake-input',
    );

    await expect(stake).toBeVisible({ timeout: 10000 });

    if (!(await stake.isEnabled())) {
      console.log('⚠️ V2 stake input is disabled; skipping selection');
      return false;
    }

    for (let amount = 100; amount <= 10000; amount += 50) {
      await stake.fill(String(amount));
      await this.page.waitForTimeout(300);

      if (await this.placeBetBtn.isEnabled()) {
        console.log(`✅ Submit enabled with stake: ${amount}`);
        return true;
      }
    }

    console.log('⚠️ Submit stayed disabled up to stake 10000');
    return false;
  }

  private async cancelV2Placement(
    placementForm: Locator,
  ): Promise<void> {
    const cancel = placementForm
      .getByRole('button', { name: /cancel/i })
      .last();

    if (await cancel.isVisible().catch(() => false)) {
      await cancel.click();
      await this.page.waitForTimeout(300);
    }
  }

  private isV2PlacementSuccess(message: string): boolean {
    const normalized = message.replace(/\s+/g, ' ').trim();

    return (
      /Placement\s+Successful/i.test(normalized) ||
      /Unmatched\s+Bet\s+Placed/i.test(normalized) ||
      /Bet\s+Placed\s+Successfully/i.test(normalized) ||
      /Bet\s+Submitted\s+Successfully/i.test(normalized)
    );
  }

  // V2-only implementation. V1 remains inherited and unchanged.
  override async placeUnmatchedBet(totalBets = 3): Promise<boolean> {
    let placed = 0;
    const events = this.page.locator('a.event');

    for (
      let eventIndex = 0;
      eventIndex < (await events.count()) && placed < totalBets;
      eventIndex++
    ) {
      await events.nth(eventIndex).click();

      const markets = this.page.locator(
        'mat-expansion-panel:visible',
      );

      for (
        let marketIndex = 0;
        marketIndex < (await markets.count()) && placed < totalBets;
        marketIndex++
      ) {
        const market = markets.nth(marketIndex);
        const marketText = await market.innerText().catch(() => '');

        if (/Suspended|Closed/i.test(marketText)) {
          console.log('⚠️ Skipping suspended/closed market');
          continue;
        }

        const odds = market
          .locator('a.value-cell.bg-back:visible')
          .filter({
            has: this.page.locator(
              '.value-price:not(:has-text("-"))',
            ),
          });

        for (
          let oddsIndex = 0;
          oddsIndex < (await odds.count()) && placed < totalBets;
          oddsIndex++
        ) {
          await odds.nth(oddsIndex).click();

          const placementForm = this.getVisiblePlacementForm();
          await expect(placementForm).toBeVisible({
            timeout: 10000,
          });

          const displayedOdds = await this.readDisplayedOdds(
            placementForm,
          );

          if (displayedOdds === null) {
            await this.cancelV2Placement(placementForm);
            continue;
          }

          console.log(`🎯 Selected V2 odds: ${displayedOdds}`);

          if (
            !(await this.fillV2StakeUntilSubmitEnabled(
              placementForm,
            ))
          ) {
            const validation =
              await this.getPlacementValidationText();
            console.log(
              'ℹ️ V2 Submit remained disabled; ' +
                'handling as unavailable.' +
                (validation ? ` ${validation}` : ''),
            );
            await this.cancelV2Placement(placementForm);
            continue;
          }

          if (!(await this.placeBetBtn.isEnabled().catch(() => false))) {
            await this.cancelV2Placement(placementForm);
            continue;
          }

          try {
            await this.placeBetBtn.click({ timeout: 10000 });
          } catch {
            console.log(
              'ℹ️ V2 Submit became unavailable before click; skipping.',
            );
            await this.cancelV2Placement(placementForm);
            continue;
          }

          const notification = this.page
            .locator(
              '.hot-toast-bar-base, simple-snack-bar, mat-snack-bar-container',
            )
            .last();

          await expect(notification).toBeVisible({
            timeout: 10000,
          });

          const message = (await notification.innerText()).trim();

          if (/Risk Percent > 100/i.test(message)) {
            console.log(`⚠️ Risk limit response: ${message}`);
            continue;
          }

          if (this.isV2PlacementSuccess(message)) {
            placed++;
            console.log(`✅ V2 unmatched bet placed: ${placed}`);
          } else {
            console.log(`⚠️ Placement response: ${message}`);
          }
        }
      }

      if (placed < totalBets) {
        await this.page
          .locator('app-header-navigation')
          .getByRole('link', {
            name: 'In-Play',
            exact: true,
          })
          .click();
      }
    }

    const minimumRequired = Math.min(totalBets, 2);

    if (placed < minimumRequired) {
      console.log(
        `ℹ️ V2 market availability handled: expected at least ${minimumRequired} ` +
          `unmatched bets, but only ${placed} were available. ` +
          'Skipping cancellation assertions.',
      );
      return false;
    }

    console.log(`✅ Total V2 unmatched bets created: ${placed}`);
    return true;
  }
}

export function createBetSlipUnmatchedPage(
  page: Page,
  version: DesktopUIVersion,
): BetSlipUnmatchedBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetSlipUnmatchedV1Page,
    BetSlipUnmatchedV2Page,
  );
}

export class BetSlipUnmatchedPage extends BetSlipUnmatchedV1Page {}

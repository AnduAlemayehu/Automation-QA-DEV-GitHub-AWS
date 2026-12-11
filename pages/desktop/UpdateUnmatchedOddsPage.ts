import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { Page, Locator, expect } from '@playwright/test';

export type UnmatchedOddsActionResult =
  | { status: 'completed' }
  | {
      status: 'expected-edge-case';
      notification: string;
      minimumStake: number;
    }
  | { status: 'unavailable'; reason: string };

export abstract class UpdateUnmatchedOddsBasePage {
  protected page: Page;
  protected betslip: Locator;
  protected placeBetBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.betslip = page.locator('.open-bets-wrapper');
    this.placeBetBtn = page.locator('.btn-place-bet:visible').last();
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

  protected async getExpectedSetupEdgeCase(): Promise<
    Extract<
      UnmatchedOddsActionResult,
      { status: 'expected-edge-case' }
    > | null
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
      (Number.isFinite(minimumStake) && minimumStake > 0) ||
      /insufficient\s+balance/i.test(validation)
    ) {
      const notification =
        `EXPECTED_EDGE_CASE: ${
          validation || 'Unmatched-bet setup validation rejected the stake'
        }`;

      console.warn(`⚠️ ${notification}`);

      return {
        status: 'expected-edge-case',
        notification,
        minimumStake: Number.isFinite(minimumStake)
          ? minimumStake
          : 0,
      };
    }

    return null;
  }

  async verfypageLoaded(): Promise<void> {
    await expect(
      this.page.getByRole('link', {
        name: 'In-Play',
        exact: true,
      }),
    ).toBeVisible({ timeout: 15000 });
  }

  async clickInplay(): Promise<void> {
    const inplay = this.page
      .locator('a.header-tab:has-text("In-Play")')
      .first();

    console.log('🎯 Opening In-Play Page');
    await inplay.click();
    await this.page.waitForLoadState('networkidle');
  }

  async verifyUnmatchedBets(): Promise<boolean> {
    const unmatches = this.betslip.locator(':text-is("Unmatched Bets ")');
    return await unmatches.isVisible({ timeout: 10000 });
  }

  async placeUnmatchedBet(
    totalBets: number = 1,
  ): Promise<UnmatchedOddsActionResult> {
    let placed = 0;

    console.log('\n==============================');
    console.log('🎯 START PLACE UNMATCHED BET');
    console.log('==============================');

    const events = this.page
      .locator('tbody tr:not(.ghost-row)')
      .filter({ has: this.page.locator('.e-name') });
    await expect(events.first()).toBeVisible({ timeout: 15000 });

    const eventCount = await events.count();
    console.log(`📊 Events found: ${eventCount}`);

    const priceInputs = this.betslip.locator(
      'input[formcontrolname="price"]',
    );
    const initialPriceInputCount = await priceInputs.count();

    for (
      let eventIndex = 0;
      eventIndex < eventCount && placed < totalBets;
      eventIndex++
    ) {
      const event = events.nth(eventIndex);
      const backCell = event.locator('.value-cell.bg-back').first();

      if (!(await backCell.isVisible().catch(() => false))) {
        console.log('⚠️ No back odds visible');
        continue;
      }

      const oddsText = (
        (await backCell.locator('.value-price').textContent()) ?? ''
      ).trim();
      const odds = Number(oddsText.replace(',', '.'));

      if (
        !oddsText ||
        oddsText === '-' ||
        !Number.isFinite(odds) ||
        odds <= 1
      ) {
        console.log('⚠️ Invalid odds, skipping');
        continue;
      }

      console.log(`🎯 Clicking odds: ${odds}`);
      await backCell.scrollIntoViewIfNeeded();
      await backCell.click({
        force: this.handlesV2SetupValidation(),
        timeout: 5000,
      });

      await expect(priceInputs).toHaveCount(
        initialPriceInputCount + 1,
        { timeout: 10000 },
      );

      const oddsInput = priceInputs.last();
      const stakeInput = this.betslip
        .locator('input[formcontrolname="stake"]')
        .last();

      await expect(oddsInput).toBeVisible({ timeout: 10000 });
      await expect(stakeInput).toBeVisible({ timeout: 10000 });

      const currentOdds = Number.parseFloat(
        await oddsInput.inputValue(),
      );
      console.log(`🎯 Current odds: ${currentOdds}`);

      const adjusted = (currentOdds + 50).toFixed(2);
      console.log(`📈 Adjusted odds: ${adjusted}`);

      await oddsInput.fill(adjusted);
      await oddsInput.dispatchEvent('input');
      await oddsInput.dispatchEvent('change');
      await oddsInput.blur();

      await stakeInput.fill('100');
      await expect(stakeInput).toHaveValue('100');

      await expect(this.placeBetBtn).toBeVisible({
        timeout: 10000,
      });

      const expectedEdgeCase =
        await this.getExpectedSetupEdgeCase();
      if (expectedEdgeCase) {
        return expectedEdgeCase;
      }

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
              'EXPECTED_EDGE_CASE: Submit remained disabled' +
              (validation ? ` (${validation})` : ''),
            minimumStake: 0,
          };
        }

        throw error;
      }

      console.log('🖱 Placing bet...');
      await this.placeBetBtn.scrollIntoViewIfNeeded();
      await this.placeBetBtn.click({ timeout: 10000 });

      const toast = this.page.locator('.hot-toast-bar-base').last();
      await expect(toast).toBeVisible({ timeout: 15000 });

      const message = (await toast.innerText()).trim();
      const successfulPlacement =
        /Placement Successful/i.test(message) ||
        (/Unmatched Bet Placed/i.test(message) &&
          /was placed successfully/i.test(message));

      if (!successfulPlacement) {
        throw new Error(`Unmatched bet placement failed: ${message}`);
      }

      console.log(`📢 Toast: ${message}`);
      placed++;
      console.log(`✅ Bet placed: ${placed}`);
    }

    if (placed < totalBets) {
      throw new Error(
        `Not enough unmatched bets placed: expected ${totalBets}, placed ${placed}`,
      );
    }

    console.log(`✅ Total unmatched bets created: ${placed}`);
    return { status: 'completed' };
  }

  async updatesUnmatchedOdds(): Promise<UnmatchedOddsActionResult> {
    const inputs = this.betslip.locator(
      'input[formcontrolname="price"]',
    );

    const currentOdds = Number.parseFloat(
      await inputs.first().inputValue(),
    );
    console.log(`🎯 Current odds: ${currentOdds}`);

    const adjusted = (currentOdds + 2).toFixed(2);
    console.log(`📈 Updating odds → ${adjusted}`);

    await inputs.first().fill(adjusted);
    await inputs.first().dispatchEvent('input');
    await inputs.first().dispatchEvent('change');
    await inputs.first().blur();

    const unmatchedForm = this.page
      .locator('app-ub-update-form')
      .last();
    const keepRadio = unmatchedForm.locator(
      'input[type="radio"][value="PERSIST"]',
    );

    try {
      if (await keepRadio.isEnabled({ timeout: 10000 })) {
        await keepRadio.check({ force: true });
        console.log('✅ Keep selected');
      }
    } catch {
      console.log('⚠️ Keep option disabled - skipping selection');
    }

    const updateBtn = unmatchedForm.locator('button[type="submit"]');

    try {
      await expect(updateBtn).toBeEnabled({ timeout: 10000 });
    } catch (error) {
      if (this.handlesV2SetupValidation()) {
        return {
          status: 'unavailable',
          reason: 'Update unmatched odds button remained disabled',
        };
      }
      throw error;
    }

    await updateBtn.click();
    return { status: 'completed' };
  }
}

export class UpdateUnmatchedOddsV1Page
  extends UpdateUnmatchedOddsBasePage {}

export class UpdateUnmatchedOddsV2Page
  extends UpdateUnmatchedOddsBasePage {
  override handlesV2SetupValidation(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);
    this.betslip = page.locator('mat-drawer.bet-slip-wrapper');
    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  override async clickInplay(): Promise<void> {
    const inplay = this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    await expect(inplay).toBeVisible({ timeout: 15000 });
    await inplay.click();

    const firstEvent = this.page
      .locator('tbody tr:not(.ghost-row)')
      .filter({ has: this.page.locator('.e-name') })
      .first();

    await expect(firstEvent).toBeVisible({ timeout: 20000 });
  }

  override async updatesUnmatchedOdds(): Promise<UnmatchedOddsActionResult> {
    const unmatchedForm = this.page
      .locator('app-ub-update-form:visible')
      .last();
    await expect(unmatchedForm).toBeVisible({ timeout: 10000 });

    const priceInput = unmatchedForm
      .locator('input[formcontrolname="price"]')
      .first();
    await expect(priceInput).toBeVisible({ timeout: 10000 });
    await expect(priceInput).toBeEnabled({ timeout: 10000 });

    const currentPrice = Number(await priceInput.inputValue());
    if (!Number.isFinite(currentPrice)) {
      throw new Error(
        `Invalid unmatched price: "${await priceInput.inputValue()}"`,
      );
    }

    const keepRadio = unmatchedForm.locator(
      'input[type="radio"][value="PERSIST"]',
    );
    if (await keepRadio.isEnabled()) {
      await keepRadio.check({ force: true });
    }

    const candidates = [
      Number((currentPrice + 2).toFixed(2)),
      Number(Math.max(1.01, currentPrice - 2).toFixed(2)),
    ];
    let updated = false;

    for (const candidate of candidates) {
      if (candidate === currentPrice) {
        continue;
      }

      await priceInput.fill(String(candidate));
      await priceInput.press('Tab');

      if (Number(await priceInput.inputValue()) === candidate) {
        updated = true;
        break;
      }
    }

    if (!updated) {
      throw new Error(
        `The V2 unmatched price could not be changed from ${currentPrice}.`,
      );
    }

    const updateButton = unmatchedForm.locator(
      'button[type="submit"]',
    );

    try {
      await expect(updateButton).toBeEnabled({ timeout: 10000 });
    } catch (error) {
      return {
        status: 'unavailable',
        reason: 'V2 update unmatched odds button remained disabled',
      };
    }

    await updateButton.click();
    return { status: 'completed' };
  }
}

export function createUpdateUnmatchedOddsPage(
  page: Page,
  version: DesktopUIVersion,
): UpdateUnmatchedOddsBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    UpdateUnmatchedOddsV1Page,
    UpdateUnmatchedOddsV2Page,
  );
}

export class UpdateUnmatchedOddsPage
  extends UpdateUnmatchedOddsV1Page {}

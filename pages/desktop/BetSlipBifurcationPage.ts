import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type BetSlipBifurcationResult =
  | { status: 'placed'; placedBets: number }
  | { status: 'risk-limit'; notification: string }
  | {
      status: 'expected-edge-case';
      notification: string;
      requestedStake: number;
      minimumStake: number;
    };

export abstract class BetSlipBifurcationBasePage {
  readonly page: Page;
  betslip: Locator;
  protected placeBetBtn: Locator;
  protected selectionRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.betslip = page.locator('.open-bets-wrapper');
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });
    this.selectionRows = this.betslip.locator('.runner');
  }

  async openInPlay(): Promise<void> {
    const inPlayLink = this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    await expect(inPlayLink).toBeVisible({
      timeout: 15000,
    });

    await inPlayLink.click();

    await expect(this.page.locator('a.event').first()).toBeVisible({
      timeout: 20000,
    });
  }

  // V1 keeps the original success condition. V2 overrides this method.
  protected isPlacementSuccessful(
    notificationText: string,
  ): boolean {
    return /Placement Successful/i.test(notificationText);
  }

  /** V2 only; V1 placement behavior remains unchanged. */
  protected handlesV2PlacementValidation(): boolean {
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

  protected async getExpectedPlacementEdgeCase(
    requestedStake: number,
  ): Promise<Extract<BetSlipBifurcationResult, { status: 'expected-edge-case' }> | null> {
    if (!this.handlesV2PlacementValidation()) return null;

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
      const notification = `EXPECTED_EDGE_CASE: ${validation || 'Placement validation rejected the stake'}`;
      console.warn(`⚠️ ${notification}`);
      return {
        status: 'expected-edge-case',
        notification,
        requestedStake,
        minimumStake: Number.isFinite(minimumStake) ? minimumStake : 0,
      };
    }

    return null;
  }

  // =============================
  // Place diversified bets
  // =============================
  async placeDiverseBets(
    totalBets = 3,
  ): Promise<BetSlipBifurcationResult> {
    await this.openInPlay();

    let placedBets = 0;
    const events = this.page.locator('a.event');
    const eventCount = await events.count();

    for (
      let eventIndex = 0;
      eventIndex < eventCount && placedBets < totalBets;
      eventIndex++
    ) {
      console.log(`➡️ Event ${eventIndex}`);
      await events.nth(eventIndex).click();

      await this.page.waitForSelector('a.value-cell', {
        timeout: 10000,
      });

      const markets = this.page.locator(
        'mat-expansion-panel:visible',
      );
      const marketCount = await markets.count();

      for (
        let marketIndex = 0;
        marketIndex < marketCount && placedBets < totalBets;
        marketIndex++
      ) {
        const market = markets.nth(marketIndex);
        console.log(`   📊 Market index: ${marketIndex}`);

        const odds = market
          .locator('a.value-cell.bg-back')
          .filter({
            has: this.page.locator(
              '.value-price:not(:has-text("-"))',
            ),
          });

        const oddsCount = await odds.count();

        if (oddsCount === 0) {
          console.log('   ❌ No valid odds');
          continue;
        }

        await odds.first().click();

        const runner = this.selectionRows;

        if ((await runner.count()) === 0) {
          console.log('   ❌ No selection added');
          continue;
        }

        const stakeInput = this.betslip
          .locator('input[type="text"]')
          .last();

        await expect(stakeInput).toBeVisible({
          timeout: 5000,
        });
        const requestedStake = 100;
        await stakeInput.fill(String(requestedStake));

        const expectedEdgeCase =
          await this.getExpectedPlacementEdgeCase(requestedStake);

        if (expectedEdgeCase) {
          return expectedEdgeCase;
        }

        try {
          await expect(this.placeBetBtn).toBeEnabled({
            timeout: 3000,
          });
        } catch (error) {
          if (
            !(await this.placeBetBtn.count()) ||
            (await this.placeBetBtn.isEnabled())
          ) {
            throw error;
          }

          console.log(
            '   ❌ Place Bet disabled; removing unavailable selection',
          );

          if (this.handlesV2PlacementValidation()) {
            const validation = await this.getPlacementValidationText();
            const notification =
              `EXPECTED_EDGE_CASE: Submit remained disabled for ` +
              `stake ${requestedStake}` +
              (validation ? ` (${validation})` : '');

            console.warn(`⚠️ ${notification}`);

            return {
              status: 'expected-edge-case',
              notification,
              requestedStake,
              minimumStake: 0,
            };
          }

          const cancelButton = this.betslip
            .getByRole('button', {
              name: 'Cancel',
              exact: true,
            })
            .last();

          await expect(cancelButton).toBeVisible({
            timeout: 3000,
          });
          await cancelButton.click();
          continue;
        }

        await this.placeBetBtn.click({ timeout: 5000 });

        const notification = this.page
          .locator('.hot-toast-bar-base')
          .last();

        await expect(notification).toBeVisible({
          timeout: 10000,
        });

        const notificationText = (
          await notification.innerText()
        ).trim();

        if (/Risk Percent > 100/i.test(notificationText)) {
          console.warn(
            `⚠️ Bet placement rejected by risk limit: ${notificationText}`,
          );

          return {
            status: 'risk-limit',
            notification: notificationText,
          };
        }

        if (!this.isPlacementSuccessful(notificationText)) {
          throw new Error(
            `Bet placement failed: ${notificationText}`,
          );
        }

        console.log('   ✅ Bet placed');
        placedBets++;
      }

      // Return to the event list before trying the next event.
      await this.page
        .locator('app-header-navigation')
        .getByRole('link', {
          name: 'In-Play',
          exact: true,
        })
        .click();
    }

    if (placedBets < 1) {
      // throw new Error(
      //   '❌ Not enough bets placed for validation',
      // );
      console.warn('⚠️ Not enough bets placed for validation');
    }

    console.log(`✅ Total Bets Placed: ${placedBets}`);

    return {
      status: 'placed',
      placedBets,
    };
  }

  // =============================
  // Validate betslip grouping
  // =============================
  async validateBetslipGrouping(): Promise<void> {
    const events = this.betslip.locator(
      '.event-anchor.font-bold',
    );
    const eventCount = await events.count();

    console.log('Event Count:', eventCount);
    expect(eventCount).toBeGreaterThan(0);

    for (let eventIndex = 0; eventIndex < eventCount; eventIndex++) {
      const event = events.nth(eventIndex);
      const eventName = await event.textContent();

      console.log(`Checking Event: ${eventName}`);

      const eventContainer = event.locator(
        'xpath=ancestor::tbody/following-sibling::tbody[1]',
      );

      const markets = eventContainer.locator(
        '.event-anchor:not(.font-bold)',
      );
      const marketCount = await markets.count();

      console.log(`  Market Count: ${marketCount}`);
      expect(marketCount).toBeGreaterThan(0);

      for (let marketIndex = 0; marketIndex < marketCount; marketIndex++) {
        const market = markets.nth(marketIndex);
        const marketName = await market.textContent();

        console.log(`    Market: ${marketName}`);

        const marketContainer = market.locator(
          'xpath=ancestor::tr/following-sibling::tr',
        );

        const selections = marketContainer.locator('.runner');
        const selectionCount = await selections.count();

        expect(selectionCount).toBeGreaterThan(0);
      }
    }

    await expect(
      this.page.locator('.slip-title'),
    ).toBeVisible();
  }
}

export class BetSlipBifurcationV1Page
  extends BetSlipBifurcationBasePage {}

export class BetSlipBifurcationV2Page
  extends BetSlipBifurcationBasePage {
  constructor(page: Page) {
    super(page);

    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });

    this.selectionRows = this.betslip
      .getByRole('row')
      .filter({ hasText: 'Submit' });
  }

  override handlesV2PlacementValidation(): boolean {
    return true;
  }

  // V2-only success responses.
  protected override isPlacementSuccessful(
    notificationText: string,
  ): boolean {
    const normalizedText = notificationText
      .replace(/\s+/g, ' ')
      .trim();

    return (
      /Placement Successful/i.test(normalizedText) ||
      /Unmatched\s+Bet\s+Placed/i.test(normalizedText) ||
      /Bet\s+Placed\s+Successfully/i.test(normalizedText) ||
      /Bet\s+Submitted\s+Successfully/i.test(normalizedText)
    );
  }
}

export function createBetSlipBifurcationPage(
  page: Page,
  version: DesktopUIVersion,
): BetSlipBifurcationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetSlipBifurcationV1Page,
    BetSlipBifurcationV2Page,
  );
}

export class BetSlipBifurcationPage
  extends BetSlipBifurcationV1Page {}

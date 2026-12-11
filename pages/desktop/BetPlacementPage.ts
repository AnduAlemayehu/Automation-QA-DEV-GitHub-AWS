import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { expect, Locator, Page } from '@playwright/test';

export type BetPlacementResult =
  | { status: 'placed'; durationSeconds: number }
  | { status: 'risk-limit'; notification: string }
  | {
      status: 'expected-edge-case';
      requestedStake: number;
      minimumStake: number;
      notification: string;
    };

export abstract class BetPlacementBasePage {
  protected readonly page: Page;

  // Event and odds
  protected readonly eventRows: Locator;
  protected readonly backOdds =
    'td.odd-cell[side="back"] .value-price';
  protected readonly eventName = '.e-name';

  // Betslip
  protected betslip: Locator;
  protected oddsInput: Locator;
  protected stakeInput: Locator;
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
    this.oddsInput = this.betslip
      .locator('input.odds-input')
      .last();
    this.stakeInput = this.betslip
      .locator('input[type="text"]')
      .last();
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });

    this.unmatchedSection = page.getByText('Unmatched', {
      exact: false,
    });
    this.unmatchedRows = page.locator(
      '[data-testid="unmatched-bet"]',
    );
    this.cancelAllBtn = page.locator(
      '[data-testid="cancel-all"]',
    );
  }

  async verfypageLoaded(): Promise<void> {
    await expect(
      this.page
        .locator('app-header-navigation')
        .getByRole('link', {
          name: 'In-Play',
          exact: true,
        }),
    ).toBeVisible({ timeout: 10000 });
  }

  async clickInplay(): Promise<void> {
    await this.page
      .locator('app-header-navigation')
      .getByRole('link', { name: 'In-Play' })
      .click();
  }

  /**
   * Accept all valid placement-success responses returned by the different
   * environments and matched/unmatched bet flows.
   */
  protected isSuccessfulPlacement(message: string): boolean {
    const normalizedMessage = message
      .replace(/\s+/g, ' ')
      .trim();

    return (
      /placement\s+successful/i.test(normalizedMessage) ||
      /unmatched\s+bet\s+placed/i.test(normalizedMessage) ||
      /bet\s+placed\s+successfully/i.test(normalizedMessage) ||
      /bet\s+submitted\s+successfully/i.test(normalizedMessage) ||
      /successfully\s+placed/i.test(normalizedMessage) ||
      /successfully\s+submitted/i.test(normalizedMessage)
    );
  }

  protected isRiskLimit(message: string): boolean {
    return /risk\s*percent\s*>\s*100/i.test(message);
  }

  /** V2 exposes the market minimum in the placement UI; V1 remains unchanged. */
  protected handlesMinimumStakeEdgeCase(): boolean {
    return false;
  }

  /** Read the minimum stake rendered by the active market/betslip. */
  protected async getDisplayedMinimumStake(): Promise<number | null> {
    const texts = [
      ...(await this.page
        .getByText(/Min\s*Bet\s*:/i)
        .allTextContents()
        .catch(() => [] as string[])),
      ...(await this.page
        .locator('.compact-validation-bar:visible, .invalid-odd:visible')
        .allTextContents()
        .catch(() => [] as string[])),
    ];

    for (const text of texts) {
      const match =
        text.match(/Min\s*Bet\s*:\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i) ||
        text.match(/stake\s+must\s+be\s+at\s+least\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)/i);
      if (!match) continue;

      const minimum = Number(match[1].replace(/,/g, ''));
      if (Number.isFinite(minimum)) return minimum;
    }

    return null;
  }

  protected async getVisiblePlacementValidation(): Promise<string> {
    const messages = await this.page
      .locator(
        'form#placementForm:visible .compact-validation-bar:visible, ' +
          'form#placementForm:visible .invalid-odd:visible',
      )
      .allTextContents()
      .catch(() => [] as string[]);

    return messages.join(' ').replace(/\s+/g, ' ').trim();
  }

  protected async expectedMinimumStakeResult(
    requestedStake: number,
  ): Promise<BetPlacementResult | null> {
    if (!this.handlesMinimumStakeEdgeCase()) return null;

    const minimumStake = await this.getDisplayedMinimumStake();
    if (minimumStake === null || requestedStake >= minimumStake) return null;

    const notification = `Stake ${requestedStake} is below the market minimum ${minimumStake}`;
    console.warn(`⚠️ Expected edge case: ${notification}`);

    return {
      status: 'expected-edge-case',
      requestedStake,
      minimumStake,
      notification,
    };
  }

  // =============================
  // Place one bet
  // =============================
  async placingBet(
    totalBets = 1,
  ): Promise<BetPlacementResult> {
    const inPlayLink = this.page
      .locator('app-header-navigation')
      .getByRole('link', {
        name: 'In-Play',
        exact: true,
      });

    await expect(inPlayLink).toBeVisible({ timeout: 15000 });
    await inPlayLink.click();

    const events = this.page.locator('a.event');
    await expect(events.first()).toBeVisible({
      timeout: 20000,
    });

    for (let attempt = 1; attempt <= 30; attempt++) {
      const eventCount = await events.count();

      for (
        let eventIndex = 0;
        eventIndex < eventCount;
        eventIndex++
      ) {
        const event = this.page
          .locator('a.event')
          .nth(eventIndex);

        if (!(await event.isVisible())) {
          continue;
        }

        await event.click();

        const marketOdds = this.page.locator(
          'a.value-cell.bg-back',
        );

        await expect(marketOdds.first()).toBeVisible({
          timeout: 15000,
        });

        const oddsCount = await marketOdds.count();

        for (
          let oddsIndex = 0;
          oddsIndex < oddsCount;
          oddsIndex++
        ) {
          const odds = marketOdds.nth(oddsIndex);
          const oddsText = (
            await odds.locator('.value-price').textContent()
          )?.trim() ?? '';
          const price = Number(oddsText);

          if (
            !oddsText ||
            !Number.isFinite(price) ||
            price <= 1
          ) {
            continue;
          }

          await odds.click();

          const stakeInput = this.page.locator(
            'input[formcontrolname="stake"]:visible',
          ).last();

          if (!(await stakeInput.isVisible().catch(() => false))) {
            continue;
          }

          if (!(await stakeInput.isEnabled())) {
            continue;
          }

          const requestedStake = 100;
          await stakeInput.fill(String(requestedStake));

          const minimumStakeResult =
            await this.expectedMinimumStakeResult(requestedStake);

          if (minimumStakeResult) {
            return minimumStakeResult;
          }

          const validationMessage =
            await this.getVisiblePlacementValidation();

          if (/insufficient\s+balance/i.test(validationMessage)) {
            const notification = `Expected edge case: ${validationMessage}`;
            console.warn(`⚠️ ${notification}`);
            return {
              status: 'expected-edge-case',
              requestedStake,
              minimumStake: 0,
              notification,
            };
          }

          const placeBetBtn = this.placeBetBtn.last();
          await expect(placeBetBtn).toBeEnabled({
            timeout: 10000,
          });

          const startedAt = Date.now();
          await placeBetBtn.click();

          const notification = this.page
            .locator('.hot-toast-bar-base')
            .last();

          await expect(notification).toBeVisible({
            timeout: 10000,
          });

          const notificationText = (
            await notification.innerText()
          ).trim();

          if (this.isRiskLimit(notificationText)) {
            console.warn(
              `⚠️ Bet placement rejected by risk limit: ${notificationText}`,
            );

            return {
              status: 'risk-limit',
              notification: notificationText,
            };
          }

          if (!this.isSuccessfulPlacement(notificationText)) {
            throw new Error(
              `Bet placement failed: ${notificationText}`,
            );
          }

          const durationSeconds =
            (Date.now() - startedAt) / 1000;

          console.log(
            `✅ Bet placed successfully at odds ${price}`,
          );
          console.log(
            `⏱ Bet placed in ${durationSeconds.toFixed(2)} seconds`,
          );

          return {
            status: 'placed',
            durationSeconds,
          };
        }

        await inPlayLink.click();
        await expect(events.first()).toBeVisible({
          timeout: 15000,
        });
      }

      if (attempt < 30) {
        await expect(events.first()).toBeVisible({
          timeout: 15000,
        });
      }
    }

    throw new Error(
      'No valid in-play market with available back odds was found after 30 attempts',
    );
  }

  // =============================
  // Legacy unmatched-bet flow
  // =============================
  async placeUnmatchedBet(totalBets = 3): Promise<boolean> {
    let placed = 0;
    const events = this.page.locator('a.event');
    const eventCount = await events.count();

    for (
      let eventIndex = 0;
      eventIndex < eventCount && placed < totalBets;
      eventIndex++
    ) {
      await events.nth(eventIndex).click();
      await this.page.waitForSelector('a.value-cell', {
        timeout: 10000,
      });

      const markets = this.page.locator('mat-expansion-panel');
      const marketCount = await markets.count();

      for (
        let marketIndex = 0;
        marketIndex < marketCount && placed < totalBets;
        marketIndex++
      ) {
        const market = markets.nth(marketIndex);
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

        const oddsInput = this.betslip
          .locator('input.odds-input')
          .last();

        if (await oddsInput.count()) {
          const current = Number(
            await oddsInput.inputValue(),
          );
          const adjusted = (current + 7).toFixed(2);

          console.log(
            `🎯 Adjust odds ${current} → ${adjusted}`,
          );

          await oddsInput.fill(adjusted);
        }

        const stakeInput = this.betslip
          .locator('input[type="text"]')
          .last();

        await stakeInput.fill('100');
        await expect(this.placeBetBtn).toBeEnabled();
        await this.placeBetBtn.click();

        const successMessage = this.page.getByText(
          /Placement Successful|Unmatched Bet Placed|Bet placed successfully/i,
        );

        try {
          await successMessage.waitFor({ timeout: 7000 });
          placed++;
          console.log(`✅ Bet placed: ${placed}`);
          return true;
        } catch {
          console.log('❌ Failed bet');
        }
      }

      await this.page
        .locator('app-header-navigation')
        .getByRole('link', {
          name: 'In-Play',
          exact: true,
        })
        .click();
    }

    if (placed < 2) {
      throw new Error('❌ Not enough bets placed');
    }

    return true;
  }
}

export class BetPlacementV1Page extends BetPlacementBasePage {}

export class BetPlacementV2Page extends BetPlacementBasePage {
  override handlesMinimumStakeEdgeCase(): boolean {
    return true;
  }

  constructor(page: Page) {
    super(page);

    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );

    this.oddsInput = this.betslip
      .locator('input[formcontrolname="price"]')
      .last();

    this.stakeInput = page
      .locator(
        'form#placementForm:visible ' +
          'input[formcontrolname="stake"].stake-input',
      )
      .last();

    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  override async placeUnmatchedBet(
    totalBets = 3,
  ): Promise<boolean> {
    let placed = 0;
    const events = this.page.locator('a.event');

    await expect(events.first()).toBeVisible({
      timeout: 15000,
    });

    for (
      let eventIndex = 0;
      eventIndex < (await events.count());
      eventIndex++
    ) {
      await events.nth(eventIndex).click();

      const markets = this.page.locator(
        'mat-expansion-panel:visible',
      );
      const marketCount = await markets.count();

      for (
        let marketIndex = 0;
        marketIndex < marketCount;
        marketIndex++
      ) {
        const odds = markets
          .nth(marketIndex)
          .locator('a.value-cell.bg-back')
          .filter({
            has: this.page.locator(
              '.value-price:not(:has-text("-"))',
            ),
          });

        const oddsCount = await odds.count();

        for (
          let oddsIndex = 0;
          oddsIndex < oddsCount;
          oddsIndex++
        ) {
          await odds.nth(oddsIndex).click();

          const placementForm = this.page.locator(
            'form#placementForm:visible',
          ).last();

          await expect(placementForm).toBeVisible({
            timeout: 10000,
          });

          const stakeInput = placementForm.locator(
            'input[formcontrolname="stake"].stake-input',
          );

          if (!(await stakeInput.isEnabled())) {
            const cancelButton = placementForm.getByRole(
              'button',
              { name: /cancel/i },
            ).last();

            if (await cancelButton.isVisible().catch(() => false)) {
              await cancelButton.click();
            }

            continue;
          }

          const requestedStake = 100;
          await stakeInput.fill(String(requestedStake));

          const minimumStakeResult =
            await this.expectedMinimumStakeResult(requestedStake);

          if (minimumStakeResult) {
            const cancelButton = placementForm.getByRole('button', {
              name: /cancel/i,
            }).last();

            if (await cancelButton.isVisible().catch(() => false)) {
              await cancelButton.click().catch(() => undefined);
            }

            continue;
          }

          const validationMessage =
            await this.getVisiblePlacementValidation();

          if (/insufficient\s+balance/i.test(validationMessage)) {
            console.warn(
              `⚠️ Expected edge case: ${validationMessage}`,
            );

            const cancelButton = placementForm.getByRole('button', {
              name: /cancel/i,
            }).last();

            if (await cancelButton.isVisible().catch(() => false)) {
              await cancelButton.click().catch(() => undefined);
            }

            continue;
          }

          const submitButton = placementForm.getByRole('button', {
            name: 'Submit',
            exact: true,
          });

          await expect(submitButton).toBeEnabled({
            timeout: 5000,
          });

          const startedAt = Date.now();
          await submitButton.click();

          const notification = this.page
            .locator(
              '.hot-toast-bar-base, simple-snack-bar, mat-snack-bar-container',
            )
            .last();

          await expect(notification).toBeVisible({
            timeout: 10000,
          });

          const message = (await notification.innerText()).trim();

          if (this.isRiskLimit(message)) {
            console.warn(
              `⚠️ Bet placement rejected by risk limit: ${message}`,
            );
            return placed > 0;
          }

          if (!this.isSuccessfulPlacement(message)) {
            throw new Error(
              `Unmatched bet placement failed: ${message}`,
            );
          }

          const durationSeconds =
            (Date.now() - startedAt) / 1000;

          placed++;
          console.log(
            `✅ V2 unmatched bet placed: ${placed}`,
          );
          console.log(
            `⏱ Bet placed in ${durationSeconds.toFixed(2)} seconds`,
          );

          if (placed >= totalBets) {
            return true;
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

    return placed > 0;
  }
}

export function createBetPlacementPage(
  page: Page,
  version: DesktopUIVersion,
): BetPlacementBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    BetPlacementV1Page,
    BetPlacementV2Page,
  );
}

export class BetPlacementPage extends BetPlacementV1Page {}

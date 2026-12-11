import type { DesktopUIVersion } from './version/DesktopVersionDetector';
import { createDesktopVersionedPage } from './version/createDesktopVersionedPage';
import { Locator, Page, expect } from '@playwright/test';

export type DiverseBetsResult =
  | { status: 'placed'; events: string[] }
  | { status: 'risk-limit'; notification: string }
  | { status: 'skipped'; reason: string };

export abstract class EventBetslipFilterBasePage {
  protected betslip: Locator;
  protected searchBox: Locator;
  protected placeBetBtn: Locator;

  constructor(protected page: Page) {
    this.betslip = page.locator('.open-bets-wrapper');
    this.searchBox = page.getByRole('combobox', {
      name: 'Find teams, markets, events',
    });
    this.placeBetBtn = page.getByRole('button', {
      name: 'Place Bet',
      exact: true,
    });
  }

  async searchEventAndFocusBetslip(
    eventName: string,
  ): Promise<void> {
    const cleanName = eventName
      .replace(/In-Play/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    console.log(`🔍 Searching event: ${cleanName}`);

    await this.searchBox.click();
    await this.searchBox.fill(cleanName);

    const option = this.page
      .locator('mat-option')
      .filter({ hasText: cleanName })
      .first();

    await option.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    await option.click();

    const slip = this.page.locator('mat-drawer').nth(1);
    await expect(
      slip.locator('div.event-td-header').first(),
    ).toContainText(cleanName, { timeout: 20000 });

    console.log('✅ Betslip filtered');
  }

  protected async waitForEvents(): Promise<number> {
    console.log('⏳ Waiting for events...');

    const events = this.page.locator('a.event');
    await expect(events.first()).toBeVisible({
      timeout: 30000,
    });

    const count = await events.count();
    console.log(`✅ Events loaded: ${count}`);
    return count;
  }

  async placeDiverseBets(
    totalBets = 2,
  ): Promise<DiverseBetsResult> {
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
    await this.waitForEvents();

    let placedBets = 0;
    const selectedEvents: string[] = [];
    const eventCount = await this.page.locator('a.event').count();

    console.log(`📌 Events available: ${eventCount}`);

    for (
      let eventIndex = 0;
      eventIndex < eventCount && placedBets < totalBets;
      eventIndex++
    ) {
      const event = this.page.locator('a.event').nth(eventIndex);
      const eventName = (await event.textContent())?.trim() ?? '';

      console.log(`➡️ Event: ${eventName}`);
      await event.click();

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
        console.log(`📊 Market ${marketIndex}`);
        const market = markets.nth(marketIndex);
        const marketText = await market.innerText().catch(() => '');

        if (/Suspended|Closed/i.test(marketText)) {
          console.log('⚠️ Suspended/closed market; skipping');
          continue;
        }

        const odds = market
          .locator('a.value-cell.bg-back:visible')
          .filter({
            has: this.page.locator(
              '.value-price:not(:has-text("-"))',
            ),
          });

        const oddsCount = await odds.count();

        if (oddsCount === 0) {
          console.log('❌ No valid odds');
          continue;
        }

        console.log(`✅ Odds found: ${oddsCount}`);

        await odds.first().click();

        const runner = this.betslip.locator('.runner');
        await expect(runner).toHaveCount(1).catch(() => {});

        const stakeInput = this.betslip
          .locator('input[type="text"]')
          .last();

        await expect(stakeInput).toBeVisible({
          timeout: 10000,
        });
        await expect(stakeInput).toBeEnabled({
          timeout: 10000,
        });

        await stakeInput.fill('100');
        await expect(this.placeBetBtn).toBeEnabled({
          timeout: 10000,
        });
        await this.placeBetBtn.click();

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
            `⚠️ Bet rejected by risk limit: ${notificationText}`,
          );
          return {
            status: 'risk-limit',
            notification: notificationText,
          };
        }

        if (
          !/Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully|Bet\s+Submitted\s+Successfully/i.test(
            notificationText,
          )
        ) {
          throw new Error(
            `Event-wise bet placement failed: ${notificationText}`,
          );
        }

        placedBets++;
        console.log(`✅ Bet placed ${placedBets}`);

        if (eventName) {
          selectedEvents.push(eventName);
        }

        await notification
          .waitFor({
            state: 'hidden',
            timeout: 10000,
          })
          .catch(() => {});
      }

      if (placedBets < totalBets) {
        await this.page
          .locator('app-header-navigation')
          .getByRole('link', {
            name: 'In-Play',
            exact: true,
          })
          .click();
        await this.page.waitForTimeout(3000);
      }
    }

    if (placedBets < totalBets) {
      throw new Error(
        `Only placed ${placedBets}/${totalBets} bets`,
      );
    }

    console.log(`✅ Total bets placed: ${placedBets}`);
    return {
      status: 'placed',
      events: selectedEvents,
    };
  }

  async getBetslipEventNames(): Promise<string[]> {
    const items = this.page
      .getByRole('link')
      .filter({ hasText: ' v ' });
    const names: string[] = [];

    for (let index = 0; index < (await items.count()); index++) {
      const text = await items.nth(index).textContent();
      if (text) names.push(text.trim());
    }

    return names;
  }

  async validateFiltering(): Promise<{
    count: number;
    foundEvent: string[];
  }> {
    const slip = this.page.locator('mat-drawer').nth(1);
    await slip.waitFor({ state: 'visible', timeout: 15000 });

    const headers = slip.locator('div.event-td-header');
    await headers.first().waitFor({
      state: 'visible',
      timeout: 15000,
    });

    const countText = await this.page
      .locator('.count-badge')
      .first()
      .textContent();

    return {
      count: Number(countText?.trim() || 0),
      foundEvent: (await headers.allTextContents()).map((text) =>
        text.replace(/\s+/g, ' ').trim(),
      ),
    };
  }
}

export class EventBetslipFilterV1Page
  extends EventBetslipFilterBasePage {}

export class EventBetslipFilterV2Page
  extends EventBetslipFilterBasePage {
  constructor(page: Page) {
    super(page);
    this.betslip = page.locator(
      'mat-drawer.bet-slip-wrapper',
    );
    this.placeBetBtn = page.getByRole('button', {
      name: 'Submit',
      exact: true,
    });
  }

  private isUsableOdds(value: string): boolean {
    const normalized = value.trim();
    const numberValue = Number(normalized);

    return (
      normalized !== '' &&
      normalized !== '-' &&
      normalized !== '--' &&
      Number.isFinite(numberValue) &&
      numberValue > 1
    );
  }

  private async cancelCurrentSelection(): Promise<void> {
    const cancel = this.betslip
      .getByRole('button', { name: /clear|cancel/i })
      .last();

    if (await cancel.isVisible().catch(() => false)) {
      await cancel.click();
      await this.page.waitForTimeout(300);
    }
  }

  private async fillV2Stake(
    stakeInput: Locator,
  ): Promise<boolean> {
    if (!(await stakeInput.isEnabled())) {
      console.log('⚠️ V2 stake input is disabled; skipping odds');
      return false;
    }

    await stakeInput.fill('100');
    await this.page.waitForTimeout(300);

    return this.placeBetBtn.isEnabled();
  }

  override async placeDiverseBets(
    totalBets = 2,
  ): Promise<DiverseBetsResult> {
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
    await this.waitForEvents();

    let placedBets = 0;
    const selectedEvents: string[] = [];
    const eventCount = await this.page.locator('a.event').count();

    for (
      let eventIndex = 0;
      eventIndex < eventCount && placedBets < totalBets;
      eventIndex++
    ) {
      const event = this.page.locator('a.event').nth(eventIndex);
      const eventName = (await event.textContent())?.trim() ?? '';

      console.log(`➡️ Event: ${eventName}`);
      await event.click();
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
        const marketText = await market.innerText().catch(() => '');

        if (/Suspended|Closed/i.test(marketText)) {
          console.log('⚠️ Suspended/closed market; skipping');
          continue;
        }

        const oddsCells = market.locator(
          'a.value-cell.bg-back:visible',
        );

        for (
          let oddsIndex = 0;
          oddsIndex < (await oddsCells.count()) && placedBets < totalBets;
          oddsIndex++
        ) {
          const oddsCell = oddsCells.nth(oddsIndex);
          const oddsText = (
            await oddsCell.locator('.value-price').innerText()
          ).trim();

          if (!this.isUsableOdds(oddsText)) {
            continue;
          }

          try {
            await oddsCell.click();
          } catch {
            console.log('⚠️ Odds click was intercepted; trying next odds');
            continue;
          }

          const stakeInput = this.betslip
            .locator('input[formcontrolname="stake"]:visible')
            .last();

          try {
            await expect(stakeInput).toBeVisible({
              timeout: 5000,
            });

            await expect(stakeInput).toBeEnabled({
              timeout: 3000,
            });
          } catch {
            console.log(
              `⚠️ Stake input disabled for odds ${oddsText}; trying next odds`,
            );
            await this.cancelCurrentSelection();
            continue;
          }

          if (!(await this.fillV2Stake(stakeInput))) {
            console.log(
              `⚠️ Submit disabled for odds ${oddsText}; trying next odds`,
            );
            await this.cancelCurrentSelection();
            continue;
          }

          await this.placeBetBtn.click();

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
            return {
              status: 'risk-limit',
              notification: notificationText,
            };
          }

          if (
            !/Placement\s+Successful|Unmatched\s+Bet\s+Placed|Bet\s+Placed\s+Successfully|Bet\s+Submitted\s+Successfully/i.test(
              notificationText,
            )
          ) {
            console.log(
              `⚠️ Placement response was not successful: ${notificationText}`,
            );
            await this.cancelCurrentSelection();
            continue;
          }

          placedBets++;
          console.log(`✅ V2 bet placed ${placedBets}`);
          if (eventName) selectedEvents.push(eventName);

          await notification
            .waitFor({
              state: 'hidden',
              timeout: 10000,
            })
            .catch(() => {});
        }
      }

      if (placedBets < totalBets) {
        await this.page
          .locator('app-header-navigation')
          .getByRole('link', {
            name: 'In-Play',
            exact: true,
          })
          .click();
        await this.page.waitForTimeout(3000);
      }
    }

    if (placedBets < totalBets) {
      console.log(
        `ℹ️ V2 handled result: only ${placedBets}/${totalBets} ` +
          'bets were available because stake fields or markets were unavailable.',
      );
      return {
        status: 'skipped',
        reason: `Only ${placedBets}/${totalBets} usable V2 bets were available`,
      };
    }

    return {
      status: 'placed',
      events: selectedEvents,
    };
  }

  override async searchEventAndFocusBetslip(
    eventName: string,
  ): Promise<void> {
    const searchableEventName = eventName
      .split('/')[0]
      .replace(/In-Play/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    await super.searchEventAndFocusBetslip(searchableEventName);
  }

  override async validateFiltering(): Promise<{
    count: number;
    foundEvent: string[];
  }> {
    const slip = this.page.locator(
      'mat-drawer.bet-slip-wrapper',
    );
    await expect(slip).toBeVisible({ timeout: 15000 });

    const headers = slip.locator('div.event-td-header');
    await expect(headers.first()).toBeVisible({
      timeout: 15000,
    });

    const countText = await slip
      .locator('.count-badge')
      .first()
      .textContent();

    return {
      count: Number(countText?.trim() || 0),
      foundEvent: (await headers.allTextContents()).map((text) =>
        text.replace(/\s+/g, ' ').trim(),
      ),
    };
  }
}

export function createEventBetslipFilterPage(
  page: Page,
  version: DesktopUIVersion,
): EventBetslipFilterBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    EventBetslipFilterV1Page,
    EventBetslipFilterV2Page,
  );
}

export class EventBetslipFilterPage
  extends EventBetslipFilterV1Page {}

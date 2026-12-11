import { Page, expect, Locator } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";
import { ensureMinimumStake } from "./MobileMinimumStake";

export abstract class MobileBetPlacementBasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // Version-specific UI
  protected abstract get menuButton(): Locator;
  protected abstract get navigationButton(): Locator;

  async verifyPageLoaded() {
    await expect(this.navigationButton).toBeVisible({
      timeout: 15000,
    });
  }

  async openMenu() {
    await this.menuButton.click();
  }

  async closeMenu() {
    const closeBtn = this.page.locator(
      'header.nav-header ion-menu-toggle ion-button'
    );

    await expect(closeBtn).toBeVisible({
      timeout: 15000,
    });

    await closeBtn.click();
  }

  async navigateToInPlay() {
    await this.navigationButton.click();

    const soccerTab = this.page.getByRole('tab', {
      name: 'SOCCER',
    });

    await expect(soccerTab).toBeVisible({
      timeout: 10000,
    });

    await soccerTab.click();
  }

  async checkNoEvents() {
    return await this.page
      .getByText('No events Found', { exact: true })
      .isVisible()
      .catch(() => false);
  }

  async navigateToAvailableMarket() {
    const sportsTabs = [
      'SOCCER',
      'TENNIS',
      'CRICKET',
      'HORSE',
      'GREYHOUND',
    ];

    for (const sport of sportsTabs) {
      try {
        console.log(`🔍 Checking ${sport}`);

        const tab = this.page.getByRole('tab', {
          name: new RegExp(sport, 'i'),
        });

        if (!(await tab.isVisible().catch(() => false))) {
          continue;
        }

        await tab.click();

        await this.page.waitForTimeout(2000);

        // No events
        const noEvents = this.page
          .getByText('No events Found', { exact: true })
          .first();

        if (
          await noEvents
            .isVisible()
            .catch(() => false)
        ) {
          console.log(`⚠️ ${sport}: No events`);
          continue;
        }

        // Suspended
        const suspended = this.page
          .getByText('Suspended', { exact: true })
          .first();

        if (
          await suspended
            .isVisible()
            .catch(() => false)
        ) {
          console.log(`⚠️ ${sport}: Suspended`);
          continue;
        }

        const oddsButtons = this.page
          .getByRole('button')
          .filter({
            hasText: /^[0-9]+(\.[0-9]+)?$/,
          });

        const count = await oddsButtons.count();

        if (count === 0) {
          console.log(`⚠️ ${sport}: No odds`);
          continue;
        }

        for (let i = 0; i < count; i++) {
          const odd = oddsButtons.nth(i);

          if (
            !(await odd.isVisible().catch(() => false))
          ) {
            continue;
          }

          if (
            !(await odd.isEnabled().catch(() => false))
          ) {
            continue;
          }

          await odd.click();

          const stakeInput =
            this.page.getByPlaceholder('Stake');

          if (
            await stakeInput
              .isVisible()
              .catch(() => false)
          ) {
            console.log(
              `✅ Found valid market in ${sport}`
            );

            return true;
          }
        }
      } catch {
        console.log(
          `⚠️ Failed checking ${sport}`
        );
      }
    }

    return false;
  }

  async placingBet() {
    const marketFound =
      await this.navigateToAvailableMarket();

    // if (!marketFound) {
    //   throw new Error(
    //     '❌ No active betting market found'
    //   );
    // }

    const stakeInput =
      this.page.getByPlaceholder('Stake');

    await expect(stakeInput).toBeVisible({
      timeout: 10000,
    });

    await stakeInput.fill('100');
    await ensureMinimumStake(this.page, 100);

    const placeBetBtn =
      this.page.getByRole('button', {
        name: 'Place Bet',
        exact: true,
      });

    await expect(placeBetBtn).toBeEnabled();

    const startTime = Date.now();

    await placeBetBtn.click();

    const status = this.page.getByRole('status');

    await expect(status).toBeVisible({
      timeout: 30000,
    });

    const loadTime =
      (Date.now() - startTime) / 1000;

    console.log(
      `⏱ Bet placed in ${loadTime.toFixed(2)}s`
    );

    return Number(loadTime.toFixed(2));
  }

  async placeUnmatchedBet() {
    const marketFound =
      await this.navigateToAvailableMarket();

    if (!marketFound) {
      throw new Error(
        '❌ No active betting market found'
      );
    }

    const oddInput =
      this.page.getByPlaceholder('Odd');

    await expect(oddInput).toBeVisible({
      timeout: 10000,
    });

    const currentOdd = parseFloat(
      await oddInput.inputValue()
    );

    const unmatchedOdd =
      Math.ceil(currentOdd + 10);

    console.log(
      `🎯 Adjusting odd from ${currentOdd} → ${unmatchedOdd}`
    );

    await oddInput.clear();
    await oddInput.fill(
      unmatchedOdd.toString()
    );

    const stakeInput =
      this.page.getByPlaceholder('Stake');

    await stakeInput.fill('100');
    await ensureMinimumStake(this.page, 100);

    const placeBetBtn =
      this.page.getByRole('button', {
        name: 'Place Bet',
        exact: true,
      });

    await expect(placeBetBtn).toBeEnabled();

    const startTime = Date.now();

    await placeBetBtn.click();

    await expect(
      this.page.getByText(
        'Bet Placed but Unmatched'
      )
    ).toBeVisible({
      timeout: 30000,
    });

    const placementTime = Number(
      (
        (Date.now() - startTime) /
        1000
      ).toFixed(2)
    );

    console.log(
      `✅ Unmatched bet placed in ${placementTime}s`
    );

    return placementTime;
  }

  async placeSingleClickBet() {
    const marketFound =
      await this.navigateToAvailableMarket();

    if (!marketFound) {
      throw new Error(
        '❌ No active betting market found'
      );
    }

    const placeBetBtn =
      this.page.getByRole('button', {
        name: 'Place Bet',
        exact: true,
      });

    await expect(placeBetBtn).toBeVisible({
      timeout: 10000,
    });

    await expect(placeBetBtn).toBeEnabled();

    const startTime = Date.now();

    await placeBetBtn.click();

    const matchedMsg =
      this.page.getByText(
        'Bet Placed and Matched'
      );

    const unmatchedMsg =
      this.page.getByText(
        'Bet Placed but Unmatched'
      );

    await expect(async () => {
      const matched =
        await matchedMsg
          .isVisible()
          .catch(() => false);

      const unmatched =
        await unmatchedMsg
          .isVisible()
          .catch(() => false);

      expect(
        matched || unmatched
      ).toBeTruthy();
    }).toPass({
      timeout: 30000,
    });

    const placementTime = Number(
      (
        (Date.now() - startTime) /
        1000
      ).toFixed(2)
    );

    console.log(
      `✅ Single Click Bet placed in ${placementTime}s`
    );

    return placementTime;
  }

  async placeBetForCashout() {
    let marketFound = false;

    try {
      marketFound =
        await this.navigateToAvailableMarket();
    } catch {
      marketFound = false;
    }

    if (!marketFound) {
      console.log(
        '⚠️ No In-Play events found. Switching to Upcoming.'
      );

      await this.page
        .getByRole('button', {
          name: 'Upcoming',
        })
        .click();

      marketFound =
        await this.navigateToAvailableMarket();
    }

    if (!marketFound) {
      throw new Error(
        '❌ No active betting market found for cashout'
      );
    }

    const stakeInput =
      this.page.getByPlaceholder('Stake');

    await expect(stakeInput).toBeVisible({
      timeout: 10000,
    });

    await stakeInput.fill('100');
    await ensureMinimumStake(this.page, 100);

    const placeBetBtn =
      this.page.getByRole('button', {
        name: 'Place Bet',
        exact: true,
      });

    await expect(placeBetBtn).toBeEnabled();

    await placeBetBtn.click();

    await expect(
      this.page.getByText(
        /Bet Placed and Matched|Bet Placed but Unmatched/i
      )
    ).toBeVisible({
      timeout: 30000,
    });

    console.log(
      '✅ Bet created for cashout'
    );
  }

  async openMyBets() {
    const myBetsTab =
      this.page.getByRole('tab', {
        name: /My Bets/i,
      });

    await myBetsTab.click();

    await expect(myBetsTab).toBeVisible();
  }

  async cashOutBet() {
    const noOpenBets =
      this.page.getByText(
        'No open bets available.'
      );

    if (
      await noOpenBets
        .isVisible()
        .catch(() => false)
    ) {
      throw new Error(
        '❌ No open bets available for cashout'
      );
    }

    const firstBet =
      this.page
        .locator('.table-container tbody tr')
        .first();

    await expect(firstBet).toBeVisible({
      timeout: 20000,
    });

    await firstBet.click();

    const cashOutBtn =
      this.page
        .getByRole('button')
        .filter({
          hasText: /Cashout/i,
        })
        .first();

    await expect(cashOutBtn).toBeVisible({
      timeout: 20000,
    });

    const startTime = Date.now();

    await cashOutBtn.click();

    await expect(
      this.page.getByText(
        /Cash-out Bet Placed and/i
      )
    ).toBeVisible({
      timeout: 30000,
    });

    const duration = Number(
      (
        (Date.now() - startTime) /
        1000
      ).toFixed(2)
    );

    console.log(
      `✅ Cashout completed in ${duration}s`
    );

    return duration;
  }
}

export class MobileBetPlacementFactory {

  static create(
    page: Page,
    version: MobileUIVersion
  ): MobileBetPlacementBasePage {

    switch (version) {
      case 'v1':
        return new MobileBetPlacementV1Page(page);

      case 'v2':
        return new MobileBetPlacementV2Page(page);

      case 'v3':
        return new MobileBetPlacementV2Page(page);

      default:
        throw new Error(
          `Unsupported mobile UI version: ${version}`
        );
    }
  }
}

export class MobileBetPlacementV1Page
  extends MobileBetPlacementBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.getByRole('button', {
      name: 'menu',
    });
  }

  protected get navigationButton(): Locator {
    return this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });
  }
}

export class MobileBetPlacementV2Page
  extends MobileBetPlacementBasePage {

  constructor(page: Page) {
    super(page);
  }

  protected get menuButton(): Locator {
    return this.page.locator('ion-menu-button');
  }

  protected get navigationButton(): Locator {
    return this.page.getByRole('button', {
      name: 'Upcoming',
    });
  }
}

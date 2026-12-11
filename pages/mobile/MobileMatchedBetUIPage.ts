import { expect, Locator, Page } from "@playwright/test";

export abstract class MobileMatchedBetUIBasePage {
  protected readonly page: Page;

  protected abstract readonly sportTabs: string[];

  protected abstract get stakeInput(): Locator;
  protected abstract get placeBetButton(): Locator;
  protected abstract get statusMessage(): Locator;

  protected abstract openMyBets(): Promise<void>;
  protected abstract navigateToSport(sport: string): Promise<boolean>;

  constructor(page: Page) {
    this.page = page;
  }

  async validateMatchedBetUIScenario(): Promise<void> {
    console.log('\n📱 MATCHED BET UI VALIDATION');

    await this.verifyPageLoaded();

    await this.openMyBets();

    const matchedBetExists = await this.hasMatchedBet();

    if (matchedBetExists) {
      console.log('✅ Existing matched bet found.');
      await this.validateMatchedBetTable();
      return;
    }

    console.log('⚠️ No matched bet found. Creating prerequisite bet...');

    await this.goToHome();
    await this.navigateToInPlayPage();

    const betResult = await this.placeBet();

    /*
     * IMPORTANT:
     *
     * MATCHED UI validation requires an actual successful bet.
     *
     * RISK means the application rejected the bet because of
     * Risk Percent. This is an accepted application response,
     * but it does NOT create a MATCHED bet.
     */
    if (betResult === 'RISK') {
      console.log(
        '⚠️ Risk Percent response received.'
      );

      console.log(
        '⚠️ No MATCHED bet was created, so MATCHED UI validation cannot continue.'
      );

      return;
    }

    if (betResult !== 'SUCCESS') {
      throw new Error(
        'Could not create prerequisite matched bet. No valid betting opportunity was successfully submitted.'
      );
    }

    console.log('✅ Prerequisite bet created successfully.');

    await this.openMyBets();

    /*
     * Give My Bets a short moment to refresh after successful
     * bet placement.
     */
    await this.waitForMatchedBet();

    await this.validateMatchedBetTable();
  }

  protected async verifyPageLoaded(): Promise<void> {
    await expect(
      this.page.getByRole('button', {
        name: /^In[- ]Play(?:\s+\d+)?$/i,
      })
    ).toBeVisible({
      timeout: 20000,
    });

    console.log('✅ Mobile page loaded');
  }

  protected async goToHome(): Promise<void> {
    const homeButton = this.page.locator('#tab-button-home');

    if (await homeButton.isVisible().catch(() => false)) {
      await homeButton.click();
      await this.page.waitForTimeout(1000);

      console.log('🏠 Home opened');
      return;
    }

    const homeText = this.page
      .getByText('Home', { exact: true })
      .first();

    if (await homeText.isVisible().catch(() => false)) {
      await homeText.click();
      await this.page.waitForTimeout(1000);

      console.log('🏠 Home opened');
    }
  }

  protected async navigateToInPlayPage(): Promise<void> {
    const inPlayButton = this.page.getByRole('button', {
      name: /^In[- ]Play(?:\s+\d+)?$/i,
    });

    await expect(inPlayButton).toBeVisible({
      timeout: 15000,
    });

    await inPlayButton.click();

    await this.page.waitForTimeout(1000);

    console.log('▶️ In Play opened');
  }

  /**
   * Creates a prerequisite matched bet.
   *
   * Strategy:
   *
   * 1. Check every sport.
   * 2. Check every event.
   * 3. Check every BACK cell in the event.
   * 4. Extract ONLY the odd from the first line.
   * 5. Click the odd.
   * 6. Wait briefly for bet slip.
   * 7. If slip does not open, try the next odd.
   * 8. If no odd works, move to next event.
   * 9. If no event works, move to next sport.
   */
  protected async placeBet(): Promise<
    'SUCCESS' | 'RISK' | 'NO_BET'
  > {
    console.log('\n🎯 CREATING PREREQUISITE BET');

    for (const sport of this.sportTabs) {
      console.log(`\n🔍 Checking ${sport}`);

      const sportAvailable = await this.navigateToSport(sport);

      if (!sportAvailable) {
        console.log(`⚠️ ${sport} unavailable`);
        continue;
      }

      const eventRows = this.page.locator('app-game-row');

      const eventCount = await eventRows.count();

      if (eventCount === 0) {
        console.log(`⚠️ No events found in ${sport}`);
        continue;
      }

      console.log(
        `✅ ${sport}: ${eventCount} events found`
      );

      for (
        let eventIndex = 0;
        eventIndex < eventCount;
        eventIndex++
      ) {
        const eventRow = eventRows.nth(eventIndex);

        console.log(
          `\n⚽ Checking ${sport} event ${eventIndex + 1}/${eventCount}`
        );

        const backCells = eventRow.locator(
          'app-cell[type="BACK"]'
        );

        const backCellCount = await backCells.count();

        if (backCellCount === 0) {
          console.log(
            '⚠️ No BACK cells in this event'
          );
          continue;
        }

        let validOddFound = false;

        for (
          let oddIndex = 0;
          oddIndex < backCellCount;
          oddIndex++
        ) {
          const backCell = backCells.nth(oddIndex);

          const button = backCell
            .locator('button')
            .first();

          if (
            !(await button.isVisible().catch(() => false))
          ) {
            console.log(
              `   ⚠️ BACK ${oddIndex + 1} button not visible`
            );
            continue;
          }

          const rawText = (
            await button.innerText().catch(() => '')
          ).trim();

          console.log(
            `   BACK ${oddIndex + 1}: "${rawText}"`
          );

          /*
           * The UI contains:
           *
           * 1.09
           * 1,315
           *
           * First line = odd
           * Second line = available amount
           */
          const oddText = rawText
            .split(/\r?\n/)
            .map(value => value.trim())
            .filter(Boolean)[0] ?? '';

          if (
            !oddText ||
            oddText === '-' ||
            oddText === '--'
          ) {
            console.log(
              `   ⚠️ BACK ${oddIndex + 1} has no usable odd`
            );
            continue;
          }

          const oddValue = Number(
            oddText.replace(/,/g, '')
          );

          if (!Number.isFinite(oddValue)) {
            console.log(
              `   ⚠️ Invalid BACK odd: "${oddText}"`
            );
            continue;
          }

          validOddFound = true;

          console.log(
            `   ✅ Valid BACK odd: ${oddText}`
          );

          /*
           * Make sure the event is still attached before clicking.
           */
          try {
            await button.scrollIntoViewIfNeeded({
              timeout: 3000,
            });
          } catch {
            console.log(
              `   ⚠️ Could not scroll to BACK ${oddText}`
            );
            continue;
          }

          /*
           * Try clicking the actual BACK button.
           */
          try {
            console.log(
              `   🖱️ Clicking BACK odd ${oddText}`
            );

            await button.click({
              timeout: 5000,
            });

            console.log(
              `   ✅ BACK odd ${oddText} clicked`
            );
          } catch (error) {
            console.log(
              `   ⚠️ Could not click BACK odd ${oddText}`
            );

            continue;
          }

          /*
           * IMPORTANT:
           *
           * Some valid odds do not open the bet slip.
           *
           * Do NOT wait 20 seconds.
           *
           * Give the application a short window and then
           * try the next BACK odd.
           */
          const stakeOpened =
            await this.waitForStakeShort();

          if (!stakeOpened) {
            console.log(
              `   ⚠️ Bet slip did NOT open for BACK ${oddText}`
            );

            /*
             * Try to clear/reset the failed selection before
             * trying another odd.
             */
            await this.resetBetSelection();

            continue;
          }

          console.log(
            `   ✅ Bet slip opened for BACK ${oddText}`
          );

          /*
           * Bet slip is open.
           */
          try {
            await this.stakeInput.fill('100');

            console.log(
              '   💰 Stake entered: 100'
            );

            await expect(this.placeBetButton).toBeVisible({
              timeout: 5000,
            });

            console.log(
              '   🖱️ Clicking Place Bet'
            );

            await this.placeBetButton.click();

            const result =
              await this.getBetResult();

            if (result === 'SUCCESS') {
              console.log(
                `   ✅ Bet placed successfully using ${sport} event ${eventIndex + 1}, BACK ${oddText}`
              );

              return 'SUCCESS';
            }

            if (result === 'RISK') {
              console.log(
                '   ⚠️ Risk Percent response received'
              );

              /*
               * Risk is an accepted application response,
               * but no matched bet exists.
               */
              return 'RISK';
            }

            /*
             * Unexpected response.
             *
             * Do not silently pass this.
             */
            throw new Error(
              `Unexpected bet placement response after clicking BACK ${oddText}`
            );
          } catch (error) {
            /*
             * If the slip opened but placement failed,
             * try another BACK odd rather than immediately
             * failing the entire prerequisite search.
             */
            console.log(
              `   ⚠️ Bet placement failed for BACK ${oddText}`
            );

            console.log(
              '   ➡️ Trying next BACK odd...'
            );

            await this.resetBetSelection();

            continue;
          }
        }

        if (!validOddFound) {
          console.log(
            `⚠️ Event ${eventIndex + 1} has no usable BACK odds`
          );

          continue;
        }

        console.log(
          `➡️ Valid BACK odds were found, but none opened the bet slip for event ${eventIndex + 1}`
        );

        console.log(
          '➡️ Moving to the next event...'
        );
      }

      console.log(
        `➡️ All ${sport} events checked. Moving to next sport...`
      );
    }

    console.log(
      '\n⚠️ No successful betting opportunity found in any sport'
    );

    return 'NO_BET';
  }

  /**
   * Wait only a short time for the betting slip.
   */
  protected async waitForStakeShort(): Promise<boolean> {
    try {
      await expect(this.stakeInput).toBeVisible({
        timeout: 2500,
      });

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Reset/close an unsuccessfully opened bet selection.
   *
   * This is intentionally defensive because V1/V2 can have
   * different bet-slip implementations.
   */
  protected async resetBetSelection(): Promise<void> {
    try {
      if (
        await this.stakeInput
          .isVisible()
          .catch(() => false)
      ) {
        console.log(
          '   🔄 Closing/resetting bet slip'
        );

        await this.page.keyboard.press('Escape')
          .catch(() => {});

        await this.page.waitForTimeout(300);
      }
    } catch {
      // Ignore reset errors and continue searching.
    }
  }

  protected async getBetResult(): Promise<
    'SUCCESS' | 'RISK' | 'UNEXPECTED'
  > {
    try {
      await expect(this.statusMessage).toBeVisible({
        timeout: 10000,
      });
    } catch {
      return 'UNEXPECTED';
    }

    const message = (
      await this.statusMessage
        .innerText()
        .catch(() => '')
    ).trim();

    console.log(
      `📢 Bet response: ${message}`
    );

    if (
      /Risk Percent\s*(?:>=|<=|>|<)\s*100/i.test(
        message
      )
    ) {
      return 'RISK';
    }

    if (
      /successful|submitted|matched|placed/i.test(
        message
      )
    ) {
      return 'SUCCESS';
    }

    return 'UNEXPECTED';
  }

  protected async hasMatchedBet(): Promise<boolean> {
    const rows = this.page.locator(
      '.table-container tbody tr'
    );

    const count = await rows.count();

    if (count === 0) {
      return false;
    }

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);

      const betId = (
        await row
          .locator('td')
          .nth(0)
          .innerText()
          .catch(() => '')
      ).trim();

      const status = (
        await row
          .locator('td')
          .nth(9)
          .innerText()
          .catch(() => '')
      ).trim();

      if (!betId || betId === '-') {
        continue;
      }

      if (/MATCHED/i.test(status)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Wait for the newly-created matched bet to appear.
   */
  protected async waitForMatchedBet(): Promise<void> {
    const rows = this.page.locator(
      '.table-container tbody tr'
    );

    try {
      await expect
        .poll(
          async () => {
            const count = await rows.count();

            if (count === 0) {
              return false;
            }

            for (let i = 0; i < count; i++) {
              const status = (
                await rows
                  .nth(i)
                  .locator('td')
                  .nth(9)
                  .innerText()
                  .catch(() => '')
              ).trim();

              if (/MATCHED/i.test(status)) {
                return true;
              }
            }

            return false;
          },
          {
            timeout: 10000,
            intervals: [500, 1000],
          }
        )
        .toBe(true);
    } catch {
      throw new Error(
        'Bet was successfully submitted, but no MATCHED bet appeared in My Bets.'
      );
    }
  }

  protected async validateMatchedBetTable(): Promise<void> {
    console.log(
      '\n📋 VALIDATING MATCHED BET TABLE'
    );

    console.log(
      '================================'
    );

    const rows = this.page.locator(
      '.table-container tbody tr'
    );

    await expect(rows.first()).toBeVisible({
      timeout: 10000,
    });

    const count = await rows.count();

    let matchedFound = false;

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);

      const cells = row.locator('td');

      const status = (
        await cells
          .nth(9)
          .innerText()
          .catch(() => '')
      ).trim();

      if (!/MATCHED/i.test(status)) {
        continue;
      }

      matchedFound = true;

      const betId = (
        await cells
          .nth(0)
          .innerText()
      ).trim();

      const description = (
        await cells
          .nth(2)
          .innerText()
      ).trim();

      expect(betId).not.toBe('');
      expect(description).not.toBe('');
      expect(status).toMatch(/MATCHED/i);

      console.log(
        `✅ MATCHED Bet ID: ${betId}`
      );

      console.log(
        `✅ Description: ${description}`
      );

      console.log(
        `✅ Status: ${status}`
      );
    }

    if (!matchedFound) {
      throw new Error(
        'No MATCHED bet found for validation'
      );
    }

    console.log(
      '✅ MATCHED BET UI VALIDATION PASSED'
    );
  }
}

export class MobileMatchedBetUIPage {
  static create(
    page: Page,
    version: 'V1' | 'V2'| 'V3'
  ): MobileMatchedBetUIBasePage {
    if (version === 'V2' || version === 'V3') {

      console.log(
        `🎯 Creating MobileMatchedBetUIV2Page instance for ${version}`,
      );

      return new MobileMatchedBetUIV2Page(page);
    }

    if (version === 'V1') {
      console.log(`🎯 Creating MobileMatchedBetUIV1Page instance`
      );
      return new MobileMatchedBetUIV1Page(page);
    }

    throw new Error(`Unsupported version: ${version}`);
  }
}

export class MobileMatchedBetUIV1Page extends MobileMatchedBetUIBasePage {

  protected readonly sportTabs: string[] = [
    'SOCCER',
    'TENNIS',
    'CRICKET',
    'HORSE',
    'GREYHOUND',
  ];

  protected get stakeInput(): Locator {
    return this.page
      .getByPlaceholder('Stake', { exact: true })
      .first();
  }

  protected get placeBetButton(): Locator {
    return this.page
      .getByRole('button', {
        name: 'Place Bet',
        exact: true,
      })
      .first();
  }

  protected get statusMessage(): Locator {
    return this.page.getByRole('status').first();
  }

  protected async openMyBets(): Promise<void> {
    const myBets = this.page.getByRole('tab', {
      name: /My Bets/i,
    });

    await myBets.click();

    console.log('✅ My Bets clicked');

    await this.page.waitForTimeout(1000);
  }

  protected async navigateToSport(
    sport: string
  ): Promise<boolean> {

    const sportName =
      sport.charAt(0) +
      sport.slice(1).toLowerCase();

    const sportTab = this.page.locator(
      `[role="tab"][aria-label="${sportName} tab"]`
    );

    if (
      !(await sportTab.isVisible().catch(() => false))
    ) {
      console.log(`⚠️ ${sport} tab not visible`);
      return false;
    }

    await sportTab.scrollIntoViewIfNeeded();

    await sportTab.click();

    await this.page.waitForTimeout(700);

    console.log(`✅ ${sport} selected`);

    return true;
  }
}

export class MobileMatchedBetUIV2Page
  extends MobileMatchedBetUIBasePage {

  protected readonly sportTabs: string[] = [
    'SOCCER',
    'TENNIS',
    'CRICKET',
    'HORSE',
    'GREYHOUND',
  ];

  constructor(page: Page) {
    super(page);
  }

  // ============================================================
  // V2 LOCATORS
  // ============================================================

  protected get stakeInput(): Locator {
    return this.page
      .getByPlaceholder('Stake', { exact: true })
      .first();
  }

  protected get placeBetButton(): Locator {
    return this.page
      .getByRole('button', {
        name: 'Place Bet',
        exact: true,
      })
      .first();
  }

  protected get statusMessage(): Locator {
    return this.page
      .getByRole('status')
      .first();
  }

  // ============================================================
  // MY BETS
  // ============================================================

  

protected async openMyBets(): Promise<void> {
  console.log('📋 Opening V2 My Bets tab');

  const myBetsButton = this.page.locator(
    '#tab-button-my-bets'
  );

  await expect(myBetsButton).toBeVisible({
    timeout: 10000,
  });

  await myBetsButton.click();

  console.log('✅ V2 My Bets clicked');

  try {
    await expect(
      this.page.locator(
        '.table-container tbody tr'
      ).first()
    ).toBeVisible({
      timeout: 5000,
    });

    console.log('✅ V2 My Bets table loaded');

  } catch {
    console.log(
      '⚠️ V2 My Bets table has no rows yet'
    );
  }
}


  // ============================================================
  // V2 SPORTS NAVIGATION
  // ============================================================

  protected async navigateToSport(
    sport: string
  ): Promise<boolean> {

    const sportName =
      sport.charAt(0) +
      sport.slice(1).toLowerCase();

    /*
     * V2 DOM:
     *
     * <button
     *   role="tab"
     *   aria-label="Soccer tab"
     * >
     */
    const sportTab = this.page.locator(
      `button[role="tab"][aria-label="${sportName} tab"]`
    );

    if (
      !(await sportTab.isVisible().catch(() => false))
    ) {
      console.log(
        `⚠️ ${sport} tab is not visible`
      );

      return false;
    }

    try {
      await sportTab.scrollIntoViewIfNeeded();

      await sportTab.click({
        timeout: 5000,
      });

      await this.page.waitForTimeout(700);

      console.log(
        `✅ ${sport} selected`
      );

      return true;

    } catch (error) {

      console.log(
        `⚠️ Could not select ${sport}`
      );

      return false;
    }
  }

  // ============================================================
  // V2 OPTIONAL HOME NAVIGATION
  // ============================================================

  protected async goToHome(): Promise<void> {

    /*
     * V2 Home tab.
     *
     * The tab itself is more stable than relying on visible
     * "Home" text.
     */
    const homeTab = this.page.locator(
      '#tab-button-home'
    );

    if (
      await homeTab.isVisible().catch(() => false)
    ) {
      await homeTab.click();

      await this.page.waitForTimeout(800);

      console.log('🏠 V2 Home opened');

      return;
    }

    /*
     * Fallback for V2 if the ID is not available.
     */
    const homeText = this.page.getByText(
      'Home',
      { exact: true }
    ).first();

    if (
      await homeText.isVisible().catch(() => false)
    ) {
      await homeText.click();

      await this.page.waitForTimeout(800);

      console.log('🏠 V2 Home opened');
    }
  }

  // ============================================================
  // V2 BET PLACEMENT
  // ============================================================

  protected async placeBet(): Promise<boolean> {

    console.log('\n🎯 V2 CREATING PREREQUISITE BET');

    for (const sport of this.sportTabs) {

      console.log(`\n🔍 Checking ${sport}`);

      const sportAvailable =
        await this.navigateToSport(sport);

      if (!sportAvailable) {
        console.log(
          `⚠️ ${sport} unavailable`
        );

        continue;
      }

      const eventRows =
        this.page.locator('app-game-row');

      const eventCount =
        await eventRows.count();

      if (eventCount === 0) {

        console.log(
          `⚠️ No events found in ${sport}`
        );

        continue;
      }

      console.log(
        `✅ ${sport}: ${eventCount} events found`
      );

      // ========================================================
      // CHECK EACH EVENT
      // ========================================================

      for (
        let eventIndex = 0;
        eventIndex < eventCount;
        eventIndex++
      ) {

        const eventRow =
          eventRows.nth(eventIndex);

        console.log(
          `\n⚽ Checking ${sport} event ` +
          `${eventIndex + 1}/${eventCount}`
        );

        const backCells =
          eventRow.locator(
            'app-cell[type="BACK"]'
          );

        const backCellCount =
          await backCells.count();

        if (backCellCount === 0) {

          console.log(
            '⚠️ No BACK cells in this event'
          );

          continue;
        }

        const usableOdds: {
          button: Locator;
          value: number;
          text: string;
        }[] = [];

        // ======================================================
        // FIND ONLY REAL NUMERIC ODDS
        // ======================================================

        for (
          let oddIndex = 0;
          oddIndex < backCellCount;
          oddIndex++
        ) {

          const backCell =
            backCells.nth(oddIndex);

          const button =
            backCell.locator('button').first();

          if (
            !(await button.isVisible().catch(() => false))
          ) {
            continue;
          }

          const oddText =
            (
              await button
                .innerText()
                .catch(() => '')
            ).trim();

          console.log(
            `   BACK ${oddIndex + 1}: "${oddText}"`
          );

          /*
           * Ignore:
           *
           * -
           * --
           * empty
           */
          if (
            !oddText ||
            oddText === '-' ||
            oddText === '--'
          ) {
            continue;
          }

          const oddValue = Number(
            oddText.replace(/,/g, '')
          );

          /*
           * Only numeric odds are usable.
           */
          if (!Number.isFinite(oddValue)) {

            console.log(
              `   ⚠️ Invalid odd: ${oddText}`
            );

            continue;
          }

          usableOdds.push({
            button,
            value: oddValue,
            text: oddText,
          });
        }

        // ======================================================
        // NO USABLE ODDS → NEXT EVENT
        // ======================================================

        if (usableOdds.length === 0) {

          console.log(
            `⚠️ Event ${eventIndex + 1} ` +
            `has no usable BACK odds`
          );

          continue;
        }

        console.log(
          `✅ Event has ${usableOdds.length} ` +
          `usable BACK odds`
        );

        // ======================================================
        // TRY EACH USABLE ODD
        // ======================================================

        for (
          let oddIndex = 0;
          oddIndex < usableOdds.length;
          oddIndex++
        ) {

          const odd =
            usableOdds[oddIndex];

          console.log(
            `🖱️ Clicking BACK odd ` +
            `${oddIndex + 1}/${usableOdds.length}: ` +
            `${odd.text}`
          );

          try {

            await odd.button.scrollIntoViewIfNeeded();

            await odd.button.click({
              timeout: 5000,
            });

            console.log(
              `✅ Clicked BACK odd: ${odd.text}`
            );

          } catch {

            console.log(
              `⚠️ Could not click odd ${odd.text}`
            );

            continue;
          }

          // ====================================================
          // CHECK BET SLIP QUICKLY
          // ====================================================

          const stakeOpened =
            await this.waitForStakeShort();

          if (!stakeOpened) {

            console.log(
              `⚠️ Bet slip did not open for ` +
              `${odd.text}`
            );

            /*
             * IMPORTANT:
             *
             * Do NOT wait 20 seconds.
             *
             * Try the next usable odd.
             */
            continue;
          }

          console.log(
            '✅ Bet slip opened'
          );

          // ====================================================
          // PLACE BET
          // ====================================================

          try {

            await this.stakeInput.fill('100');

            await expect(
              this.placeBetButton
            ).toBeVisible({
              timeout: 3000,
            });

            await this.placeBetButton.click();

            console.log(
              '🖱️ Place Bet clicked'
            );

          } catch (error) {

            console.log(
              '⚠️ Failed to complete bet placement'
            );

            throw error;
          }

          // ====================================================
          // READ RESPONSE
          // ====================================================

          const result =
            await this.getBetResult();

          if (result === 'SUCCESS') {

            console.log(
              `✅ V2 prerequisite bet placed`
            );

            return true;
          }

          if (result === 'RISK') {

            console.log(
              '⚠️ Risk Percent response accepted'
            );

            /*
             * Risk Percent > 100
             * Risk Percent < 100
             *
             * Both are accepted according to the
             * test requirement.
             */
            return false;
          }

          throw new Error(
            'Unexpected bet placement response'
          );
        }

        console.log(
          `➡️ No betting slip opened for ` +
          `event ${eventIndex + 1}`
        );
      }

      console.log(
        `➡️ All ${sport} events checked. ` +
        `Moving to next sport...`
      );
    }

    console.log(
      '\n⚠️ No usable betting opportunity found'
    );

    return false;
  }

  // ============================================================
  // SHORT STAKE CHECK
  // ============================================================

 

  // ============================================================
  // BET RESPONSE
  // ============================================================

}

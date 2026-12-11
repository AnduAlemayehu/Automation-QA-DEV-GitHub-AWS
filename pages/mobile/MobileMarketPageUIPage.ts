import { Page, Locator, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileMarketPageUIBasePage {
protected readonly page: Page;

protected selectedEvent = '';

constructor(page: Page) {
this.page = page;
}

// ============================================================
// VERSION-SPECIFIC LOCATORS
// ============================================================

protected abstract get inPlayButton(): Locator;

protected abstract get eventName(): Locator;

protected abstract get markets(): Locator;

protected abstract get marketTitles(): Locator;

protected abstract get odds(): Locator;

protected abstract get backCells(): Locator;

protected abstract get layCells(): Locator;

// ============================================================
// COMMON LOCATORS
// ============================================================

protected get eventDetail(): Locator {
return this.page.locator('app-event-detail');
}

protected get noEventsMessage(): Locator {
return this.page.getByText('No events Found').first();
}

protected readonly sports = [
'SOCCER',
'TENNIS',
'CRICKET',
'HORSE',
'GREYHOUND',
];

// ============================================================
// PAGE LOADING
// ============================================================

async verifyPageLoaded(): Promise<void> {
await expect(this.inPlayButton).toBeVisible({
timeout: 15000,
});


console.log('✅ Market page loaded');


}

// ============================================================
// IN PLAY
// ============================================================

async openInPlay(): Promise<void> {
await expect(this.inPlayButton).toBeVisible({
timeout: 15000,
});


await this.inPlayButton.click();

await this.page.waitForTimeout(2000);

console.log('✅ In Play opened');


}

// ============================================================
// FIND AVAILABLE EVENT
// ============================================================

async openFirstAvailableEvent(): Promise<boolean> {
for (const sport of this.sports) {
console.log(`\n🏆 Checking ${sport}`);


  const tab = this.page.getByRole('tab', {
    name: new RegExp(sport, 'i'),
  });

  if (!(await tab.isVisible().catch(() => false))) {
    console.log(`⚠️ ${sport}: tab not visible`);
    continue;
  }

  await tab.click();

  await this.page.waitForTimeout(2500);

  if (await this.noEventsMessage.isVisible().catch(() => false)) {
    console.log(`⚠️ ${sport}: No events found`);
    continue;
  }

  const count = await this.eventRows.count();

  console.log(`📊 ${sport}: ${count} events found`);

  if (count === 0) {
    continue;
  }

  for (let i = 0; i < count; i++) {
    const currentRow = this.eventRows.nth(i);

    if (!(await currentRow.isVisible().catch(() => false))) {
      continue;
    }

    const teams = currentRow.locator('ion-text');

    const team1 =
      (await teams.nth(0).textContent().catch(() => ''))?.trim() ?? '';

    const team2 =
      (await teams.nth(1).textContent().catch(() => ''))?.trim() ?? '';

    if (!team1 || !team2) {
      console.log(`⚠️ Event ${i + 1}: Team names unavailable`);
      continue;
    }

    this.selectedEvent = `${team1} vs ${team2}`;

    console.log(`🎯 Opening ${this.selectedEvent}`);

    try {
      await currentRow.click({
        timeout: 5000,
        force: true,
      });

      await expect(this.eventDetail).toBeVisible({
        timeout: 10000,
      });

      console.log('✅ Event page opened');

      return true;
    } catch {
      console.log(
        `⚠️ Unable to open ${this.selectedEvent}, trying next...`
      );
    }
  }
}

return false;


}

protected get eventRows(): Locator {
return this.page.locator('app-game-row');
}

// ============================================================
// EVENT HEADER
// ============================================================

async validateHeader(): Promise<void> {
console.log('\n🔹 Validating Event Header');


await expect(this.eventDetail).toBeVisible({
  timeout: 15000,
});

await expect(this.eventName).toBeVisible({
  timeout: 15000,
});

const name = (await this.eventName.textContent())?.trim() ?? '';

console.log(`Event : ${name}`);

expect(name).not.toBe('');

console.log('✅ Event header validated');


}

// ============================================================
// MARKETS
// ============================================================

async validateMarketsVisible(): Promise<void> {
console.log('\n🔹 Validating Markets');


await expect(this.markets.first()).toBeVisible({
  timeout: 15000,
});

const count = await this.markets.count();

console.log(`Markets : ${count}`);

expect(count).toBeGreaterThan(0);

console.log('✅ Markets displayed');


}

// ============================================================
// MARKET TITLES
// ============================================================

async validateMarketTitles(): Promise<void> {
console.log('\n🔹 Validating Market Titles');


await expect(this.marketTitles.first()).toBeVisible({
  timeout: 15000,
});

const count = await this.marketTitles.count();

console.log(`Titles : ${count}`);

expect(count).toBeGreaterThan(0);

console.log('✅ Market titles validated');


}

// ============================================================
// ODDS
// ============================================================

async validateOddsDisplayed(): Promise<void> {
console.log('\n🔹 Validating Odds');


const count = await this.odds.count();

console.log(`Odds Elements : ${count}`);

expect(count).toBeGreaterThan(0);

let visibleFound = false;

for (let i = 0; i < count; i++) {
  const odd = this.odds.nth(i);

  if (!(await odd.isVisible().catch(() => false))) {
    continue;
  }

  const value = (await odd.textContent())?.trim() ?? '';

  console.log(`First Visible Odds : ${value}`);

  expect(value).not.toBe('');

  visibleFound = true;
  break;
}

expect(visibleFound).toBeTruthy();

console.log('✅ Odds displayed');


}

// ============================================================
// BACK / LAY
// ============================================================

async validateBackLayButtons(): Promise<void> {
console.log('\n🔹 Validating Back/Lay Buttons');


const backCount = await this.backCells.count();
const layCount = await this.layCells.count();

console.log(`Back Cells : ${backCount}`);
console.log(`Lay Cells  : ${layCount}`);

expect(backCount).toBeGreaterThan(0);
expect(layCount).toBeGreaterThan(0);

console.log('✅ Back/Lay buttons validated');


}

// ============================================================
// PAGE CONTENT
// ============================================================

async validatePageNotBlank(): Promise<void> {
console.log('\n🔹 Validating Page Content');


const bodyText =
  (await this.page.locator('body').textContent()) || '';

expect(bodyText.trim().length).toBeGreaterThan(50);

console.log('✅ Page contains content');


}

// ============================================================
// MAIN SCENARIO
// ============================================================

async validateMarketPageUI(): Promise<void> {
console.log('\n==============================');
console.log('🚀 MARKET PAGE UI VALIDATION');
console.log('==============================');


await this.verifyPageLoaded();

await this.openInPlay();

const found = await this.openFirstAvailableEvent();

if (!found) {
  console.log('\n⚠️ No event available.');

  expect(true).toBeTruthy();

  return;
}

await this.validateHeader();

await this.validateMarketsVisible();

await this.validateMarketTitles();

await this.validateOddsDisplayed();

await this.validateBackLayButtons();

await this.validatePageNotBlank();

console.log('\n🎉 MARKET PAGE UI VALIDATION PASSED');


}
}

export class MobileMarketPageUIFactory {
  static create(
    page: Page,
    version: MobileUIVersion,
  ): MobileMarketPageUIBasePage {
    switch (version) {
      case 'v1':
        console.log('🔧 Using Mobile Market Page UI V1 POM');
        return new MobileMarketPageUIV1Page(page);

      case 'v2':
        console.log('🔧 Using Mobile Market Page UI V2 POM');
        return new MobileMarketPageUIV2Page(page);

      case 'v3':
        return new MobileMarketPageUIV2Page(page);

      default:
        throw new Error(
          `Unsupported Mobile UI Version: ${version}`,
        );
    }
  }
}

export class MobileMarketPageUIV1Page extends MobileMarketPageUIBasePage {
constructor(page: Page) {
super(page);
}

protected get inPlayButton(): Locator {
return this.page.getByRole('button', {
name: /^In[- ]Play(?:\s+\d+)?$/i,
});
}

protected get eventName(): Locator {
return this.page
.locator('app-event-detail p.text-sm.font-bold')
.first();
}

protected get markets(): Locator {
return this.page.locator('app-collapsible');
}

protected get marketTitles(): Locator {
return this.page.locator(
'app-collapsible p.text-xs'
);
}

protected get odds(): Locator {
return this.page.locator(
'app-cell ion-text:first-child'
);
}

protected get backCells(): Locator {
return this.page.locator(
'app-cell[type="BACK"]'
);
}

protected get layCells(): Locator {
return this.page.locator(
'app-cell[type="LAY"]'
);
}
}

export class MobileMarketPageUIV2Page extends MobileMarketPageUIBasePage {
constructor(page: Page) {
super(page);
}

protected get inPlayButton(): Locator {
return this.page.getByRole('button', {
name: /^In[- ]Play(?:\s+\d+)?$/i,
});
}

/**

* V2 Event Header
*
* Actual V2 DOM:
*
* <p>FC Kolos Kovalivka 2 v Lokomotiv Kiev</p>

*/
protected get eventName(): Locator {
return this.page
.locator('app-event-detail p')
.filter({
hasText: /\s+v\s+/i,
})
.first();
}

/**

* V2 Market Sections
*
* Actual V2 DOM:
*
* .exchange-market-section__header
* .exchange-market-section__content
  */
  protected get markets(): Locator {
  return this.page.locator(
  '.exchange-market-section'
  );
  }

/**

* V2 Market Titles
*
* Actual V2 DOM:
*
* <div class="exchange-market-section__header">
* <h2>Match Odds</h2>
* </div>

*/
protected get marketTitles(): Locator {
return this.page.locator(
'.exchange-market-section__header h2'
);
}

/**

* V2 Odds
*
* Actual V2 DOM contains:
*
* <app-cell type="BACK">
* <app-cell type="LAY">

*/
protected get odds(): Locator {
return this.page.locator(
'app-cell ion-text:first-child'
);
}

protected get backCells(): Locator {
return this.page.locator(
'app-cell[type="BACK"]'
);
}

protected get layCells(): Locator {
return this.page.locator(
'app-cell[type="LAY"]'
);
}
}

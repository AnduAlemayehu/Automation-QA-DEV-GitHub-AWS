import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, expect } from '@playwright/test';

export abstract class HomeNavigationBasePage {

  protected consoleErrors: string[] = [];

  constructor(protected page: Page) {}

  captureConsoleErrors() {
    this.page.on('console', (msg) => {
      if (msg.type() === 'error') {
        this.consoleErrors.push(msg.text());
      }
    });
  }
async testMainMenus() {
  console.log('\n🔹 Testing Main Menu Navigation');

  const mainMenus = ['In-Play', 'My Markets'];

  for (const menu of mainMenus) {
    const start = performance.now();

    const menuItem = this.page.getByRole('link', { name: menu, exact:true })

    // ✅ wait for element
    await expect(menuItem).toBeVisible({ timeout: 15000 });

    // ✅ wait for overlays to disappear
    await this.page
      .locator('.cdk-overlay-backdrop, .loading, .spinner')
      .waitFor({ state: 'detached', timeout: 15000 })
      .catch(() => {});

    // ✅ safe click
    await menuItem.click();

    // ✅ wait for UI update (NOT networkidle)
    await expect(this.page.locator('body')).toBeVisible();

    const end = performance.now();
    const loadTime = ((end - start) / 1000).toFixed(2);

    console.log(`⏱ ${menu} loaded in ${loadTime}s`);
  }
}

  async testHeaderSports() {

    console.log('\n🔹 Testing Header Sports Navigation');

    const headerSports = [
      { name: 'Soccer', eventTypeId: 1 },
      { name: 'Cricket', eventTypeId: 4 },
      { name: 'Tennis', eventTypeId: 2 },
    ];

for (const sport of headerSports) {

  const start = performance.now();

  const header = this.page.locator('app-header-navigation');
  let tab = header.getByRole('link', { name: sport.name, exact: true }).first();
  const isHeaderTab = await tab.isVisible();

  if (!isHeaderTab) {
    const sidebar = this.page.getByRole('complementary');
    tab = sidebar.getByRole('link', { name: sport.name, exact: true }).first();

    if (!(await tab.isVisible())) {
      const allSportsLink = sidebar.getByRole('link', {
        name: 'All Sports',
        exact: true,
      });

      await expect(allSportsLink).toBeVisible({ timeout: 15_000 });
      await allSportsLink.click();
      tab = sidebar.getByRole('link', { name: sport.name, exact: true }).first();
    }

    await expect(tab).toBeVisible({ timeout: 15_000 });
  }

  await tab.click();

  await expect(this.page).toHaveURL(
    isHeaderTab
      ? new RegExp(`content:${sport.name.toLowerCase()}/in-play`)
      : new RegExp(`navigation:event_type/${sport.eventTypeId}`),
    { timeout: 30_000 },
  );

  const end = performance.now();
  const loadTime = ((end - start) / 1000).toFixed(2);

  console.log(`⏱ ${sport.name} navigation completed in ${loadTime}s`);
}
  }

  async testHighlightTabs() {

    console.log('\n🔹 Testing Highlight Tabs');

    await this.page.getByRole('link', { name: 'In-play', exact: true }).click();

    const highlightTabs = ['Cricket', 'Soccer', 'Tennis'];

    for (const tab of highlightTabs) {

      const start = performance.now();

      await this.page.getByRole('tab', { name: tab }).click();
      await this.page.waitForTimeout(500);

      const end = performance.now();
      const loadTime = ((end - start) / 1000).toFixed(2);

      console.log(`⏱ Highlight ${tab} switched in ${loadTime}s`);
    }
  }

  async verifyNoConsoleErrors() {
    expect(
      this.consoleErrors,
      `Console errors detected:\n${this.consoleErrors.join('\n')}`
    ).toHaveLength(0);
  }
}

export class HomeNavigationV1Page extends HomeNavigationBasePage {}

export class HomeNavigationV2Page extends HomeNavigationBasePage {}

export function createHomeNavigationPage(
  page: Page,
  version: DesktopUIVersion,
): HomeNavigationBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    HomeNavigationV1Page,
    HomeNavigationV2Page,
  );
}

export class HomeNavigationPage extends HomeNavigationV1Page {}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Locator, Page, expect } from "@playwright/test";

export abstract class HomeBasePage {
  // 🧭 Navigation
  dashboardMenu: Locator;

  // 🔝 Header values
  balanceValue: Locator;
  exposureValue: Locator;
  availableToBetValue: Locator;

  // 📋 Sidebar
  sidebarContainer: Locator;
  soccerLink: Locator;

  // 📊 Events table
  eventHeader: Locator;
  eventRowCell: Locator;
  backOdds: Locator;
  layOdds: Locator;
  usernameInput: Locator;
  passwordInput: Locator;
  loginButton: Locator;
  header: Locator;
  leftMenu: Locator;
  mainContent: Locator;
  disclaimer: Locator;

  constructor(protected page: Page) {
      //login locators
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Sign in' });

     // ✅ demo page Header (top navigation)
    this.header = page.getByText('In-Play').first();

    // ✅ demo page Left menu
    // this.leftMenu = page.locator('mat-drawer');
    this.leftMenu= page.locator('mat-drawer').filter({ hasText: 'starFavoritesManage' });

    // ✅ demo page Main content
    this.mainContent =  page.locator('mat-drawer-content');

    // ✅ demo page Right side disclaimer
    this.disclaimer = page.getByText(/Disclaimer/i);
    // 🧭 Home tab
    this.dashboardMenu = page.locator('app-header-navigation')
      .getByRole('link', { name: 'In-Play', exact: true });

   this.balanceValue = page.locator('.v2-stat-val').nth(0);
this.exposureValue = page.locator('.v2-stat-val').nth(1);
this.availableToBetValue = page.locator('.v2-stat-val').nth(2);
    // 📋 Sidebar (ANY of these proving sidebar loaded)
    this.sidebarContainer = page.locator(
      "mat-drawer.mat-drawer.sports-wrapper.mat-drawer-side.mat-drawer-opened",
    );

    this.soccerLink = page
      .locator("a.nav-link, a")
      .filter({ hasText: "Soccer" })
      .first();

    // 📊 Events table (use multiple strong signals)
    this.eventHeader = page.locator("tr").locator("th").first();

    this.eventRowCell = page.locator("td.event-td, td:visible").first();

    this.backOdds = page.locator("a.value-cell.bg-back").first();
    this.layOdds = page.locator("a.value-cell.bg-lay").first();
  }

  /**
   * ✅ GUARANTEED INTERACTIVE STATE
   */
  async waitForPageReady() {
    // 1️⃣ Browser readiness
    await this.page.waitForLoadState("domcontentloaded");
    await this.page.waitForLoadState("networkidle");

    // 2️⃣ Header data ready

    // await expect(this.balanceValue).toBeVisible({ timeout: 15000 });
    
    // await expect(this.exposureValue).toBeVisible({ timeout: 15000 });
    // await expect(this.availableToBetValue).toBeVisible({ timeout: 15000 });

    // 3️⃣ Navigation interactive
    await expect(this.dashboardMenu).toBeVisible();
    await expect(this.dashboardMenu).toBeEnabled();

    // 4️⃣ Sidebar fully loaded
    await expect(this.sidebarContainer).toBeVisible({ timeout: 15000 });
    await expect(this.soccerLink).toBeVisible();
    await expect(this.soccerLink).toBeEnabled();

    // 5️⃣ Events table rendered
    await expect(this.eventHeader).toBeVisible({ timeout: 15000 });
    // await expect(this.eventRowCell).toBeVisible();

    // 6️⃣ Odds are clickable (core interaction)
    await expect(this.backOdds).toBeVisible();
    await expect(this.backOdds).toBeEnabled();

    await expect(this.layOdds).toBeVisible();
    await expect(this.layOdds).toBeEnabled();
  }

  // 📊 Utility methods
  async getBalance(): Promise<number> {
    const text = await this.balanceValue.innerText();
    return Number(text.replace(/[^\d.]/g, ""));
  }

  async getExposure(): Promise<string> {
    return (await this.exposureValue.innerText()).replace(/\u00a0/g, "").trim();
  }

  async getAvailableToBet(): Promise<number> {
    const text = await this.availableToBetValue.innerText();
    return Number(text.replace(/[^\d.]/g, ""));
  }
}

export class HomeV1Page extends HomeBasePage {}

export class HomeV2Page extends HomeBasePage {}

export function createHomePage(
  page: Page,
  version: DesktopUIVersion,
): HomeBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    HomeV1Page,
    HomeV2Page,
  );
}

export class HomePage extends HomeV1Page {}

import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import {
  Page,
  Locator,
  expect,
} from "@playwright/test";

export abstract class AccountStatementCommissionBasePage {
  readonly page: Page;
  tableRows: Locator;

  constructor(page: Page) {
    this.page = page;

    this.tableRows = page.locator(
      "table tbody tr",
    );
  }

  // ------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------

  async openAccountStatement(): Promise<void> {
    await this.page
      .getByRole("button")
      .filter({
        hasText: /^$/,
      })
      .click();

    const accountStatementMenuItem =
      this.page.getByRole("menuitem", {
        name: "Account Statement",
        exact: true,
      });

    await expect(accountStatementMenuItem).toBeVisible({
      timeout: 15000,
    });

    await accountStatementMenuItem.click();

    await this.page.waitForLoadState("networkidle").catch(
      () => undefined,
    );

    console.log("✔ Account Statement opened");
  }

  // ------------------------------------------------------------
  // Filter last 15 days
  // ------------------------------------------------------------

  async applyLast15DaysFilter(): Promise<void> {
    const today = new Date();
    const from = new Date();

    from.setDate(today.getDate() - 15);

    const format = (date: Date): string =>
      `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;

    const fromInput = this.page.getByRole("textbox", {
      name: "From",
    });

    const toInput = this.page.getByRole("textbox", {
      name: "To",
    });

    await fromInput.fill(format(from));
    await toInput.fill(format(today));
    await toInput.press("Enter");

    await this.page.waitForLoadState("networkidle").catch(
      () => undefined,
    );

    await this.page.waitForTimeout(3000);

    console.log("✔ Last 15 days filter applied");
  }

  // ------------------------------------------------------------
  // Get commission rows
  // ------------------------------------------------------------

  async getCommissionRows(): Promise<
    Array<{
      description: string;
      type: string;
    }>
  > {
    const rows = await this.tableRows.all();
    const commissionRows: Array<{
      description: string;
      type: string;
    }> = [];

    for (const row of rows) {
      const cells = await row.locator("td").all();

      if (cells.length < 12) {
        continue;
      }

      const description =
        (await cells[3].textContent())?.trim() ?? "";

      const type =
        (await cells[4].textContent())?.trim() ?? "";

      if (type.toLowerCase().includes("commission")) {
        commissionRows.push({
          description,
          type,
        });
      }
    }

    return commissionRows;
  }
}

export class AccountStatementCommissionV1Page
  extends AccountStatementCommissionBasePage {}

export class AccountStatementCommissionV2Page
  extends AccountStatementCommissionBasePage {
  override async openAccountStatement(): Promise<void> {
    const userButton = this.page.locator(
      ".v2-user-dropdown-wrapper button.user-text-dropdown-btn",
    );

    await expect(userButton).toBeVisible({
      timeout: 15000,
    });

    await userButton.click();

    const accountStatementMenuItem =
      this.page.getByRole("menuitem", {
        name: "Account Statement",
        exact: true,
      });

    await expect(accountStatementMenuItem).toBeVisible({
      timeout: 15000,
    });

    await accountStatementMenuItem.click();

    await this.page.waitForLoadState("networkidle").catch(
      () => undefined,
    );

    await expect(
      this.page.getByRole("heading", {
        name: "Account Statement",
      }),
    ).toBeVisible({
      timeout: 15000,
    });

    console.log("✔ V2 Account Statement opened");
  }
}

export function createAccountStatementCommissionPage(
  page: Page,
  version: DesktopUIVersion,
): AccountStatementCommissionBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    AccountStatementCommissionV1Page,
    AccountStatementCommissionV2Page,
  );
}

// Optional backward-compatible alias
export class AccountStatementCommissionPage
  extends AccountStatementCommissionV1Page {}

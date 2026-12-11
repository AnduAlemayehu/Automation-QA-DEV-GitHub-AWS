import type { DesktopUIVersion } from "./version/DesktopVersionDetector";
import { createDesktopVersionedPage } from "./version/createDesktopVersionedPage";

import { Page, Locator, expect } from "@playwright/test";

export abstract class NegativeBalanceBasePage {
  protected eventRows: Locator;
  protected betslip: Locator;
  protected stakeInput: Locator;
  protected placeBetBtn: Locator;

  protected backOdds = 'td.odd-cell[side="back"] .value-price';
  protected eventName = ".e-name";

  constructor(protected page: Page) {
    this.eventRows = page.locator("tbody tr:not(.ghost-row)");

    this.betslip = page.locator(".open-bets-wrapper");

    this.stakeInput = this.betslip
      .locator('input[type="text"]')
      .last();

    this.placeBetBtn = page.getByRole("button", {
      name: "Place Bet",
    });
  }

  protected parseMoney(text: string): number {
    return Number(text.replace(/[^0-9.-]+/g, ""));
  }

  /* --------------------------------
     WALLET METHODS
  -------------------------------- */

  async waitForWalletLoad() {
    await this.page.waitForSelector(".balance-val", {
      timeout: 10000,
    });

    await this.page.waitForSelector(".exposure-val");
  }

  async getWalletValues() {
    return {
      balance: this.parseMoney(
        await this.page.locator(".balance-val").innerText()
      ),

      exposure: this.parseMoney(
        await this.page
          .locator(".exposure-val")
          .first()
          .innerText()
      ),

      available: this.parseMoney(
        await this.page
          .locator(".exposure-val")
          .nth(1)
          .innerText()
      ),
    };
  }

  async waitForWalletUpdate(before: any) {
    await expect
      .poll(
        async () => {
          const wallet = await this.getWalletValues();

          return {
            exposure: wallet.exposure,
            available: wallet.available,
          };
        },
        {
          timeout: 10000,
          intervals: [1000, 2000],
        }
      )
      .not.toEqual({
        exposure: before.exposure,
        available: before.available,
      });
  }

  async validateBalanceNotNegative() {
    const wallet = await this.getWalletValues();

    console.log("Wallet Values:", wallet);

    expect(wallet.balance).toBeGreaterThanOrEqual(0);

    expect(wallet.available).toBeGreaterThanOrEqual(0);
  }

  /* --------------------------------
     BET PLACEMENT
  -------------------------------- */

  async placeSingleBet(stake = 100) {
    await this.page.waitForSelector(
      "tbody tr:not(.ghost-row)",
      {
        state: "visible",
      }
    );

    const total = await this.eventRows.count();

    if (!total) {
      throw new Error("No events found");
    }

    for (let i = 0; i < 5; i++) {
      const randomIndex = Math.floor(
        Math.random() * total
      );

      const row = this.eventRows.nth(randomIndex);

      try {
        const overlay = row.locator(
          "app-overlay .content"
        );

        if (await overlay.count()) {
          const txt = (
            (await overlay.textContent()) || ""
          ).toLowerCase();

          if (
            txt.includes("closed") ||
            txt.includes("suspended")
          ) {
            continue;
          }
        }

        const odds = row.locator(this.backOdds);

        const oddsCount = await odds.count();

        for (let j = 0; j < oddsCount; j++) {
          const oddText = (
            (await odds.nth(j).textContent()) || ""
          ).trim();

          if (!oddText || oddText === "-") {
            continue;
          }

          const odd = parseFloat(oddText);

          if (isNaN(odd) || odd <= 1) {
            continue;
          }

          await odds.nth(j).click();

          await this.stakeInput.fill(
            stake.toString()
          );

          await expect(this.stakeInput).toHaveValue(
            stake.toString()
          );

          await this.placeBetBtn.click();

          return;
        }
      } catch {
        continue;
      }
    }

    throw new Error("Could not place bet");
  }

  async placeMultipleBets(
    count = 2,
    stake = 100
  ) {
    for (let i = 0; i < count; i++) {
      console.log(`Placing Bet ${i + 1}`);

      const before =
        await this.getWalletValues();

      await this.placeSingleBet(stake);

      await this.waitForWalletUpdate(before);

      await this.validateBalanceNotNegative();
    }
  }
}

export class NegativeBalanceV1Page extends NegativeBalanceBasePage {}

export class NegativeBalanceV2Page extends NegativeBalanceBasePage {
  constructor(page: Page) {
    super(page);
    this.placeBetBtn = page.getByRole("button", {
      name: "Submit",
      exact: true,
    });
  }

  private async readHeaderAmount(label: string): Promise<number> {
    const value = this.page
      .getByText(label, { exact: true })
      .first()
      .locator("..");
    await expect(value).toBeVisible({ timeout: 15000 });

    const rawValue = await value.innerText();
    const normalized = rawValue
      .replace(label, "")
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "")
      .trim();
    const amount = Number(normalized);

    if (!normalized || !Number.isFinite(amount)) {
      throw new Error(
        `Could not read the V2 ${label} amount from "${rawValue}"`,
      );
    }

    return amount;
  }

  override async waitForWalletLoad() {
    await expect(this.page.getByText("Balance:", { exact: true }).first())
      .toBeVisible({ timeout: 15000 });
    await expect(this.page.getByText("Exposure:", { exact: true }).first())
      .toBeVisible({ timeout: 15000 });
  }

  override async getWalletValues() {
    return {
      balance: await this.readHeaderAmount("Balance:"),
      exposure: await this.readHeaderAmount("Exposure:"),
      available: await this.readHeaderAmount("Avl. to bet:"),
    };
  }
}

export function createNegativeBalancePage(
  page: Page,
  version: DesktopUIVersion,
): NegativeBalanceBasePage {
  return createDesktopVersionedPage(
    page,
    version,
    NegativeBalanceV1Page,
    NegativeBalanceV2Page,
  );
}

export class NegativeBalancePage extends NegativeBalanceV1Page {}

// MobileBetPage.ts
import { Page, expect } from '@playwright/test';
import { ensureMinimumStake } from "./MobileMinimumStake";


export class MobileBetPage {
  constructor(private page: Page) {}

  parseMoney(text: string) {
    return Number(text.replace(/[^0-9.-]+/g, ''));
  }

 async captureWallet() {
  const walletContainer = this.page.locator('div.header-balance-container');

  await expect(walletContainer).toBeVisible({ timeout: 15000 });

  const text = await walletContainer.innerText();

  return {
    available: this.parseMoney(text.match(/Avl\.:?\s*([0-9.]+)/)?.[1] || '0'),
    exposure: this.parseMoney(text.match(/Exp\.:?\s*(-?[0-9.]+)/)?.[1] || '0'),
  };
}

  async openMenu() {
    await this.page.getByRole('button', { name: 'menu' }).click();
  }

  // async closeMenu() {
  //   await this.page.locator('div').filter({ hasText:  /john|tech05|peter/i,}).nth(1).getByRole('button').click();
    
  // }
  async closeMenu() {
  const closeBtn = this.page.locator(
    'header.nav-header ion-menu-toggle ion-button'
  );

  await expect(closeBtn).toBeVisible({
    timeout: 15000
  });
  await closeBtn.click();
   await expect(
    this.page.locator('header.nav-header')
  ).toBeHidden({
    timeout: 10000
  });
}
  

  async navigateToInPlay() {
    await this.page.getByRole('button', { name: /^In[- ]Play(?:\s+\d+)?$/i }).click();
    const soccer = this.page.getByRole('tab', { name: 'SOCCER' });
    await expect(soccer).toBeVisible();
    await soccer.click()
    await this.page.waitForTimeout(5000);
  }

  async checkNoEvents() {
    const noEvents = this.page.getByText('No events Found', { exact: true });
    return await noEvents.isVisible().catch(() => false);
  }

  async placeFirstAvailableBet(stake: number) {
    await this.page.getByRole('button', { name: /\d+\.\d+/ }).first().click();
    
    const stakeInput = this.page.getByPlaceholder('Stake');
    await expect(stakeInput).toBeVisible();
    await stakeInput.fill(stake.toString());
    await ensureMinimumStake(this.page, stake);
    await this.page.getByRole('button', { name: 'Place Bet' }).click();
    const betPlaced = await expect(this.page.getByText('Bet Placed and Matched')||this.page.getByText('Bet Placed but Unmatched')).toBeVisible({ timeout: 30000 });

    return betPlaced;
  }

  
 async waitForWalletUpdate(previousAvailable: number) {
  const startTime = Date.now();

  await expect.poll(
    async () => {
      const current = await this.captureWallet().then(wallet => wallet.available);
      console.log(
        `Previous=${previousAvailable}, Current=${current}`
      );
      return current;
    },
    { timeout: 20000 }
  ).not.toBe(previousAvailable);

  return Date.now() - startTime;
}
}
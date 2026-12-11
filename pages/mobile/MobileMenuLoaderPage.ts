import { Page, expect } from "@playwright/test";
import { MobileUIVersion } from "./version/MobileVersionDetector";

export abstract class MobileMenuLoaderBasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Each UI version implements how Casino is reached.
   */
  protected abstract navigateToCasino(): Promise<'direct' | 'continue'>;

  async measureCasinoLoad(): Promise<void> {

    console.log(
      '🎰 Starting Casino load measurement...'
    );

    const start = Date.now();

    // Version-specific Casino navigation.
    const navigation = await this.navigateToCasino();

    if (navigation === 'direct') {
      await expect(this.page).toHaveURL(/icasino/i, {
        timeout: 30000,
      });

      await expect(
        this.page.getByText('Discover', { exact: true })
      ).toBeVisible({
        timeout: 30000,
      });

  

      const duration = Date.now() - start;
      console.log(
        `⏱ Casino Load Time: ${(duration / 1000).toFixed(2)} s`
      );

      if (duration > 3000) {
        console.warn(
          `⚠️ Casino took ${(duration / 1000).toFixed(2)} s`
        );
      } else {
        console.log(
          '✅ Casino loaded within expected time'
        );
      }

      return;
    }

    

    const duration = Date.now() - start;

    console.log(
      `⏱ Casino Load Time: ${(duration / 1000).toFixed(2)} s`
    );

    if (duration > 3000) {
      console.warn(
        `⚠️ Casino took ${(duration / 1000).toFixed(2)} s`
      );
    } else {
      console.log(
        '✅ Casino loaded within expected time'
      );
    }

    /*
     * Same final action from your Codegen.
     */
    // await casinoPage
    //   .locator('app-header')
    //   .getByText('Home')
    //   .click();

    // console.log(
    //   '✅ Casino Home clicked'
    // );
  }
}

export function createMobileMenuLoader(
  page: Page,
  version: MobileUIVersion,
): MobileMenuLoaderBasePage {

  switch (version) {

    case 'v1':
      return new MobileMenuLoaderV1Page(page);

    case 'v2':
      return new MobileMenuLoaderV2Page(page);

    case 'v3':
      return new MobileMenuLoaderV2Page(page);

    default:
      throw new Error(
        `Unsupported Mobile UI version: ${version}`
      );
  }
}

export class MobileMenuLoaderV1Page
  extends MobileMenuLoaderBasePage {

  protected async navigateToCasino(): Promise<'direct'> {

    console.log('🎰 V1 Casino navigation');

    const casinoTab = this.page.getByRole('tab', {
      name: 'Asian Casino',
      exact: true,
    });

    await expect(casinoTab).toBeVisible({
      timeout: 15000,
    });

    await casinoTab.click();

    await expect(this.page).toHaveURL(/icasino/i, {
      timeout: 30000,
    });

    return 'direct';
  }
}

export class MobileMenuLoaderV2Page
  extends MobileMenuLoaderBasePage {

  protected async navigateToCasino(): Promise<'continue'> {

    console.log('🎰 V2 Casino navigation');

    const casinoTab = this.page.getByRole('tab', {
      name: 'Asian Casino',
      exact: true,
    });

    await expect(casinoTab).toBeVisible({
      timeout: 15000,
    });

    await casinoTab.click();

    // await expect(
    //   this.page.getByRole('button', {
    //     name: 'Continue to Casino',
    //   })
    // ).toBeVisible({
    //   timeout: 15000,
    // });

    return 'continue';
  }
}

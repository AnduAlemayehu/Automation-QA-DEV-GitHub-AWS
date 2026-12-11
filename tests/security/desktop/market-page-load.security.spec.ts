import { test } from '../../../fixtures/security-auth.fixture';
import { createInPlayEventsPage } from '../../../pages/desktop/InPlayEventsPage';
import { createLoadMarketPage } from '../../../pages/desktop/LoadMarketPage';

test.describe('[Security][Desktop] Authenticated Market Loading', () => {

  test('Login and load in-play + market while capturing browser/network issues', async ({
    securityDesktopPage,
    securityDesktopVersion,
  }) => {

    const inplayPage =
      createInPlayEventsPage(securityDesktopPage, securityDesktopVersion);

    const marketPage =
      createLoadMarketPage(securityDesktopPage, securityDesktopVersion);


    console.log(
      '================================'
    );

    console.log(
      '🔎 SECURITY MARKET FLOW START'
    );

    console.log(
      '================================'
    );


    // ---------------------------------------------------------
    // In-Play loading
    // ---------------------------------------------------------

    console.log(
      '📊 Opening In-Play page...'
    );

    const inplayLoadTime =
      await inplayPage.openAndMeasureLoadTime();

    console.log(
      `✅ In-Play loaded in ${inplayLoadTime} seconds`
    );


    // ---------------------------------------------------------
    // Market loading
    // ---------------------------------------------------------

    console.log(
      '📈 Opening market page...'
    );

    const marketLoadTime =
      await marketPage.openAndMeasureMarketLoadTime();

    console.log(
      `✅ Market loaded in ${marketLoadTime} seconds`
    );


    // ---------------------------------------------------------
    // Keep browser alive briefly so odds/WebSocket traffic
    // has time to appear.
    // ---------------------------------------------------------

    console.log(
      '⏳ Waiting for live odds / WebSocket traffic...'
    );

    await securityDesktopPage.waitForTimeout(
      15000
    );


    console.log(
      '================================'
    );

    console.log(
      '✅ SECURITY MARKET FLOW COMPLETE'
    );

    console.log(
      '================================'
    );

  });

});

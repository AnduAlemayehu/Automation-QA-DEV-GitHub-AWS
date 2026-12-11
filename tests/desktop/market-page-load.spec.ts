import { test } from '../../fixtures/auth.fixture';
import { createInPlayEventsPage } from '../../pages/desktop/InPlayEventsPage';
import { createLoadMarketPage } from '../../pages/desktop/LoadMarketPage';

test.describe('[Desktop] Market Page Loading Test', () => {

  test('Market page should load and display markets', async ({ desktopPage, desktopVersion }) => {
    
    const inplayPage = createInPlayEventsPage(desktopPage, desktopVersion);
    const marketPage = createLoadMarketPage(desktopPage, desktopVersion);


    const InplayloadTime = await inplayPage.openAndMeasureLoadTime();

    // Optional: soft expectation (NON-blocking insight)
    test.info().annotations.push({
      type: 'InplayLoadTime',
      description: `${InplayloadTime} seconds`,
    });
  

    const MarketloadTime = await marketPage.openAndMeasureMarketLoadTime();

    // Non-blocking informational annotation
    test.info().annotations.push({
      type: 'MarketLoadTime',
      description: `${MarketloadTime} seconds`,
    });
  });


});

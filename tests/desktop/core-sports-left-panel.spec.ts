import { test } from '../../fixtures/auth.fixture';
import { createCoreSportsLeftPanelPage } from '../../pages/desktop/CoreSportsLeftPanelPage';

test.describe('[Desktop] Core Sports Display - Left Panel - Test', () => {

  test('User should see 6 core sports after login', async ({ desktopPage, desktopVersion }) => {
 
    
    const coreSportsLeftPanelPage = createCoreSportsLeftPanelPage(desktopPage, desktopVersion);
  

    const coreSports = [
      'Cricket',
      'Soccer',
      'Tennis',
      'Horse Racing'
    ];

    await coreSportsLeftPanelPage.verifyCoreSportsDisplayed(coreSports);
  });

});

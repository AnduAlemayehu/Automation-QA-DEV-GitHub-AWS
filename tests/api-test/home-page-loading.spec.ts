import { test } from '../../fixtures/auth.fixture';
import { createHomeNavigationPage } from '../../pages/desktop/HomeNavigationPage';

test('Desktop Main navigation speed and loading Test', async ({ desktopPage, desktopVersion }) => {
  const homeNav = createHomeNavigationPage(desktopPage, desktopVersion);

  homeNav.captureConsoleErrors();

  await homeNav.testMainMenus();
  await homeNav.testHeaderSports();
//   await homeNav.testHighlightTabs();

  await homeNav.verifyNoConsoleErrors();
});
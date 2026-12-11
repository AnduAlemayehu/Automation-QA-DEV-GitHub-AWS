import { test } from '../../fixtures/auth.fixture';
import { createMyAccountPage } from '../../pages/desktop/MyAccountPage';

import profileData from '../../data/profileData.json';

test.describe('[Desktop] My Account - Edit Profile Test', () => {
  test('User should edit and save profile changes successfully', async ({ desktopPage, desktopVersion }) => {
    const myAccountPage = createMyAccountPage(desktopPage, desktopVersion);

   
    await myAccountPage.openMyAccount();
    await myAccountPage.editProfile(profileData);
    await myAccountPage.saveChanges();
    await myAccountPage.verifyProfileSaved();
  });
});

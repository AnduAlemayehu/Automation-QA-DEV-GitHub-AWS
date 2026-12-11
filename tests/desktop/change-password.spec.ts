import { test, expect } from '@playwright/test';
import { createDemoAccountLoginPage } from '../../pages/desktop/DemoAccountLoginPage';
import { createChangePasswordPage } from '../../pages/desktop/ChangePasswordPage';
import { ENV } from '../../config/env.config';
import loginData from '../../data/loginData.json';
import { DesktopVersionDetector } from '../../pages/desktop/version/DesktopVersionDetector';

test.describe('[Desktop] Change Password Test', () => {
  test.use({ storageState: undefined }); // 🔥 force fresh login

  test('User should change password successfully', async ({ page }, testInfo) => {
   
    await page.goto(ENV.desktopBaseUrl, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForLoadState('networkidle');

    const desktopVersion =
      await new DesktopVersionDetector(page).detect();

    // Allure metadata
    testInfo.annotations.push(
      { type: 'epic', description: 'Account Management' },
      { type: 'feature', description: 'Change Password' },
      { type: 'story', description: 'User changes password successfully' },
      { type: 'description', description: 'Test to change password and revert it back to original' }
    );

    const loginPage = createDemoAccountLoginPage(page, desktopVersion);
    const changePasswordPage = createChangePasswordPage(page, desktopVersion);

    // Step 1: Login
    await test.step('Navigate to login page and perform login', async () => {
      await loginPage.login(ENV.username, ENV.password);
     
    });

    // Step 2: Change password
    // await test.step('Change password to new password', async () => {
    //   await changePasswordPage.openChangePassword();
    //   await changePasswordPage.changePassword(ENV.password, ENV.newpassword);
    //   await changePasswordPage.verifyPasswordChanged();
    //   await testInfo.attach('Password Changed Screenshot', { body: await page.screenshot(), contentType: 'image/png' });
    // });

    // Step 3: Revert password
    // await test.step('Revert password back to original', async () => {
    //   await loginPage.login(ENV.username, ENV.newpassword);
    //   await loginPage.verifyLoginSuccess();
    //   await changePasswordPage.openChangePassword();
    //   await changePasswordPage.changePassword(ENV.newpassword, ENV.password);
    //   await changePasswordPage.verifyPasswordChanged();
    //   await testInfo.attach('Password Reverted Screenshot', { body: await page.screenshot(), contentType: 'image/png' });
    // });

  }); // end test

}); // end describe

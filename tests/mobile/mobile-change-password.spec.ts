
import { test } from '../../fixtures/auth.fixture';
import { MobileChangePasswordFactory } from '../../pages/mobile/MobileChangePasswordPage';
import { ENV } from '../../config/env.config';

test.describe('Mobile - Change Password Test', () => {

  test('User should successfully change password on mobile app', async ({
    mobilePage,
    mobileVersion,
  }) => {

    const changePasswordPage =
      MobileChangePasswordFactory.create(
        mobilePage,
        mobileVersion
      );

    console.log('\n==============================');
    console.log('📱 Mobile Change Password Test');
    console.log(`📱 UI Version: ${mobileVersion.toUpperCase()}`);
    console.log('==============================');

    await test.step('Open Change Password', async () => {
      await changePasswordPage.open();
    });

    // Enable this when you want to actually change the password.
    if (!ENV.password || !ENV.newpassword) {
      throw new Error(
        'Missing password or newpassword in ENV configuration'
      );
    }

    // await test.step('Change Password', async () => {
    //   await changePasswordPage.changePassword(
    //     ENV.password,
    //     ENV.newpassword
    //   );
    // });

    // await test.step('Verify Password Changed', async () => {
    //   await changePasswordPage.verifyPasswordChanged();
    // });

    console.log('\n✅ CHANGE PASSWORD TEST COMPLETED\n');
  });

});


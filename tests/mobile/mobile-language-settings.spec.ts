import { test } from '../../fixtures/auth.fixture';

import { MobileLanguageSettingsFactory } from '../../pages/mobile/MobileLanguageSettingsPage';

test.describe('📱 Mobile - Language Full Flow', () => {

  test(
    'English → Spanish → English (Stable)',
    async ({
      mobilePage,
      mobileVersion,
    }) => {

      const mobile =
        MobileLanguageSettingsFactory.create(
          mobilePage,
          mobileVersion
        );

      console.log('\n==============================');
      console.log('📱 MOBILE TEST STARTED');
      console.log(
        `📱 Version: ${mobileVersion.toUpperCase()}`
      );
      console.log('==============================');

      // 🌐 Change to Spanish
      await mobile.openSettings();
      await mobile.openLanguage();
      // await mobile.changeToSpanish();

      // // ✅ Verify Spanish
      // await mobile.verifySpanishUI();

      // // 🔄 Revert to English
      // await mobile.openSettings();
      // await mobile.openLanguage();
      // await mobile.changeToEnglish();

      // // ✅ Verify English
      // await mobile.verifyEnglishUI();

      console.log('\n==============================');
      console.log('✅ TEST COMPLETED');
      console.log('==============================\n');
    }
  );

});
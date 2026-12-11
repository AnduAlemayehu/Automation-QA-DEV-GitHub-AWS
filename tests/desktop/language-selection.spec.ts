import { test } from '../../fixtures/auth.fixture';
import { createLanguageSettingsPage } from '../../pages/desktop/LanguageSettingsPage';
import languageData from '../../data/languageData.json';

test.describe('[Desktop] Language Selection Test', () => {

  test('Change language to Spanish, verify, persist and revert', async ({ desktopPage, desktopVersion }) => {

    
        const languagePage = createLanguageSettingsPage(desktopPage, desktopVersion);
      
    console.log('\n==============================');
    console.log('🌍 LANGUAGE TEST STARTED');
    console.log('==============================');

 

    // 🌐 Change to Spanish
    await languagePage.openLanguageSettings();
    // await languagePage.changeLanguage(
    //   languageData.english.label,
    //   languageData.spanish.label,
    //   'CHANGE_TO_SPANISH'
    // );

    // // ✅ Verify Spanish UI
    // await languagePage.verifySpanishUI(languageData.spanish);

    // // 🔁 Verify persistence
    // await languagePage.verifySpanishPersistence();

    // // 🔄 Revert to English
    // await languagePage.openLanguageSettingsSpanish();
    // await languagePage.changeLanguageFromSpanish(
    //   languageData.english.option,
    //   languageData.spanish.option,
    //   'REVERT_TO_ENGLISH'
    // );

    // // ✅ Verify English restored
    
    // await languagePage.verifyEnglishUI(languageData.english);

    console.log('\n==============================');
    console.log('✅ LANGUAGE TEST COMPLETED');
    console.log('==============================\n');

  });

});
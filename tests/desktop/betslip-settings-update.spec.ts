import { test } from '../../fixtures/auth.fixture';
import { createBetslipSettingsPage } from '../../pages/desktop/BetslipSettingsPage';
import testData from '../../data/betslipSettingsData.json'
import loginData from '../../data/loginData.json';

test.describe('[Desktop] Betslip Settings - Data Driven Test', () => {

  test('Modify, persist and revert betslip settings', async ({ desktopPage, desktopVersion }) => {

    const betslipPage = createBetslipSettingsPage(desktopPage, desktopVersion);


      

  console.log('\n==============================');
  console.log('🚀 TEST STARTED');
  console.log('==============================');



  await betslipPage.openSettings();

  // 🔹 Modify
  await betslipPage.selectRadio(testData.modifySettings.flashMode);
  await betslipPage.selectRadio(testData.modifySettings.persistence);
  await betslipPage.selectRadio(testData.modifySettings.appearance);

  await betslipPage.editStake(
    testData.revertSettings.originalStake,
    testData.modifySettings.newStake
  );

  await betslipPage.saveSettings('MODIFICATION');

  console.log('\n🔁 Refreshing to verify persistence...');
  
await desktopPage.locator('app-header-navigation')
  .getByRole('link', { name: 'In-Play' })
  .click();
  await betslipPage.openSettings();

  await betslipPage.verifyRadioSelected(testData.modifySettings.flashMode);
  await betslipPage.verifyRadioSelected(testData.modifySettings.persistence);
  await betslipPage.verifyRadioSelected(testData.modifySettings.appearance);
  await betslipPage.verifyStakeVisible(testData.modifySettings.newStake);

  console.log('\n🔄 Reverting settings back to original values...');

  // 🔹 Revert
  await betslipPage.selectRadio(testData.revertSettings.flashMode);
  await betslipPage.selectRadio(testData.revertSettings.persistence);
  await betslipPage.selectRadio(testData.revertSettings.appearance);

  await betslipPage.editStake(
    testData.modifySettings.newStake,
    testData.revertSettings.originalStake
  );

  await betslipPage.saveSettings('REVERT');

  console.log('\n==============================');
  console.log('✅ TEST COMPLETED SUCCESSFULLY');
  console.log('==============================\n');
  });

});
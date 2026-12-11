import { test } from '../../fixtures/auth.fixture';
import { MobilePastBetsFactory } from '../../pages/mobile/MobilePastBetsPage';


test.describe('📱 Mobile Past Bets Download', () => {

   test(
    'Validate Export XLS Download',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(300000);

    
      console.log('\n==============================');
      console.log('📱 MOBILE PAST BETS DOWNLOAD VALIDATION');
      console.log(`📱 UI VERSION: ${mobileVersion}`);
      console.log('==============================');

      const pastBets = MobilePastBetsFactory.create(
        mobilePage,
        mobileVersion,
      );

    


    await pastBets.openMenu();
    await pastBets.navigateToPastBets();

    await pastBets.selectBetType('Settled Bets');
   
    await pastBets.selectLast15DaysFilter();

    await pastBets.exportPastBets();



      console.log('\n==============================');
      console.log('✅ PAST BETS DOWNLOAD TEST COMPLETED');
      console.log('==============================\n');
  });

});
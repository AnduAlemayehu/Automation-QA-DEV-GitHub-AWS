import { test } from '../../fixtures/auth.fixture';
import { MobilePastBetsFactory } from '../../pages/mobile/MobilePastBetsPage';

test.describe('📱 Mobile Past Bets Validation', () => {

  test('Validate Settled Bets', async ({ mobilePage, mobileVersion }) => {
    const pastBets = MobilePastBetsFactory.create(mobilePage, mobileVersion);

    await pastBets.openMenu();
    await pastBets.navigateToPastBets();

    // await pastBets.selectSettledBets();
    await pastBets.selectBetType('Settled Bets');
   
    await pastBets.selectLast15DaysFilter();

    await pastBets.verifySettledHeaders();


      console.log('\n==============================');
      console.log('✅ PAST BETS SETTLED TEST COMPLETED');
      console.log('==============================\n');

  });


});

import { test } from '../../fixtures/auth.fixture';
import { MobilePastBetsFactory } from '../../pages/mobile/MobilePastBetsPage';

test.describe('📱 Mobile Past Bets Validation', () => {
  test(
    'Validate Cancelled-void-lapsed Bets',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(300000);

      console.log('\n==============================');
      console.log('📱 MOBILE PAST BETS VALIDATION');
      console.log(`📱 UI VERSION: ${mobileVersion}`);
      console.log('==============================');

      const pastBets = MobilePastBetsFactory.create(
        mobilePage,
        mobileVersion,
      );

      await pastBets.openMenu();

      await pastBets.navigateToPastBets();

      console.log('\n🔹 Validating Cancelled Bets');

      await pastBets.selectBetType('Cancelled Bets');
      await pastBets.selectLast15DaysFilter();
      await pastBets.verifyPastBetHeaders();

      console.log('✅ Cancelled Bets headers validated');

      console.log('\n🔹 Validating Lapsed Bets');

      await pastBets.selectBetType('Lapsed Bets');
      await pastBets.verifyPastBetHeaders();

      console.log('✅ Lapsed Bets headers validated');

      console.log('\n🔹 Validating Voided Bets');

      await pastBets.selectBetType('Voided Bets');
      await pastBets.verifyPastBetHeaders();

      console.log('✅ Voided Bets headers validated');

      console.log('\n==============================');
      console.log('✅ PAST BETS TEST COMPLETED');
      console.log('==============================\n');
    },
  );
});

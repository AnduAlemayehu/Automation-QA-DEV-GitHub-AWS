import { test } from '../../fixtures/auth.fixture';
import { createBetPlacementPage } from './../../pages/desktop/BetPlacementPage';

import betStakeData from '../../data/betStakeData.json';



test.describe('[Desktop] Place Unmatched Bet Test', () => {

  test('Place Unmatched Bet', async ({ desktopPage, desktopVersion }) => {
    const betPage = createBetPlacementPage(desktopPage, desktopVersion);
   

    const stake = String(betStakeData[0].stake);


    console.log('\n==============================');
    console.log('🎯 Place Unmatched Bet Test start');
    console.log('==============================');


   await betPage.verfypageLoaded();
   // 🔹 Place 2 placing 
  
    const success = await betPage.placeUnmatchedBet(1);
   

    if (success=== true) {
      console.log('✅ Unmatched bet placed successfully');
    } else {
      console.log('❌ Failed to place unmatched bet');
    }
  });

});
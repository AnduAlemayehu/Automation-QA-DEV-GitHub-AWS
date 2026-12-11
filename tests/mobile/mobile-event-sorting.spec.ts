import { test } from '../../fixtures/auth.fixture';
import { MobileEventSortingFactory } from '../../pages/mobile/MobileEventSortingPage';

test.describe('[Mobile] Event Sorting Validation', () => {
  test(
    'Validate event sorting by Name and Volume',
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(300000);

      const sortingPage = MobileEventSortingFactory.create(
        mobilePage,
        mobileVersion
      );

      console.log('\n================================');
      console.log('📱 Mobile Event Sorting');
      console.log(
        `📱 UI Version: ${mobileVersion.toUpperCase()}`
      );
      console.log('================================');

      await sortingPage.validateSortingFlow();

      console.log('\n✅ TEST COMPLETED\n');
    }
  );
});
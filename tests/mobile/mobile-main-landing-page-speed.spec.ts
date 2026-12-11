
import { test } from '../../fixtures/auth.fixture';
import { MobileLandingPageFactory } from '../../pages/mobile/MobileLandingPage';

test.describe(
  'Mobile - Post Login Landing Page Load - ENV Smoke',
  () => {
    test(
      '@User Mobile: Verify landing page immediately after login',
      async ({
        mobilePage,
        mobileVersion,
      }) => {
        console.log('');
        console.log(
          '======================================',
        );
        console.log(
          '📱 MOBILE POST-LOGIN LANDING PAGE PERFORMANCE TEST',
        );
        console.log(
          '======================================',
        );

        // ==========================================
        // Version already detected by auth fixture
        // ==========================================

        console.log(
          `📱 DEPLOYED MOBILE VERSION: ${mobileVersion.toUpperCase()}`,
        );

        // ==========================================
        // Create version-specific Landing POM
        // ==========================================

        const landingPage =
          MobileLandingPageFactory.create(
            mobilePage,
            mobileVersion,
          );

        console.log(
          `🔧 Using Mobile Landing Page ${mobileVersion.toUpperCase()} POM`,
        );

        // ==========================================
        // Start timing AFTER login
        //
        // The auth fixture has already completed:
        // Login → successful authentication
        //
        // Now we measure how quickly the landing
        // page is ready after login.
        // ==========================================

        const startTime = Date.now();

        console.log('');
        console.log(
          '🚀 Validating landing page immediately after login...',
        );

        // ==========================================
        // Validate post-login landing page
        // ==========================================

        await landingPage.verifyInitialLandingPageComponents();

        // ==========================================
        // Calculate post-login landing ready time
        // ==========================================

        const loadTime =
          Date.now() - startTime;

        console.log('');
        console.log(
          `📱⏱ Post-Login Landing UI Ready Time: ` +
          `${(loadTime / 1000).toFixed(3)} s`,
        );

        // ==========================================
        // Performance target
        // ==========================================

        const performanceTarget = 1500;

        if (loadTime <= performanceTarget) {
          console.log(
            `✅ Performance PASSED: ` +
            `${(loadTime / 1000).toFixed(3)}s <= 1.5s`,
          );
        } else {
          console.warn(
            `⚠️ Performance WARNING: ` +
            `expected <= 1.5s but took ` +
            `${(loadTime / 1000).toFixed(3)}s`,
          );
        }

        console.log('');
        console.log(
          `📱 Final Version: ${mobileVersion.toUpperCase()}`,
        );

        console.log(
          '======================================',
        );
        console.log(
          '✅ MOBILE POST-LOGIN LANDING PAGE TEST COMPLETED',
        );
        console.log(
          '======================================',
        );
      },
    );
  },
);


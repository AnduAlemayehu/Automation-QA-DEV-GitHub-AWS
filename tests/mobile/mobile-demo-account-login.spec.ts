
import { test, expect } from '@playwright/test';
import { ENV } from '../../config/env.config';
import { MobileLandingPageFactory } from '../../pages/mobile/MobileLandingPage';
import type { MobileUIVersion } from '../../pages/mobile/version/MobileVersionDetector';

test.describe(
  'Mobile - Demo Page Load - ENV Smoke',
  () => {
    test(
      '@User Mobile: Initial demo page load speed and components',
      async ({ page }) => {
        console.log('');
        console.log(
          '======================================',
        );
        console.log(
          '📱 MOBILE DEMO LANDING PAGE PERFORMANCE TEST',
        );
        console.log(
          '======================================',
        );

        const startTime = Date.now();

        // ==========================================
        // Open landing page
        // ==========================================

        await page.goto(ENV.mobileBaseUrl, {
          waitUntil: 'domcontentloaded',
        });

        console.log(
          '✅ Mobile landing page opened',
        );

        const body = page.locator('body');

        await expect(body).toBeVisible({
          timeout: 15_000,
        });

        // ==========================================
        // Detect version directly in SPEC
        // ==========================================

        console.log(
          '🔍 Detecting deployed Mobile UI version...',
        );

        let mobileVersion: MobileUIVersion | null =
          null;

        const detectionStart = Date.now();

        while (
          Date.now() - detectionStart <
          15_000
        ) {
          const bodyClass =
            await body.getAttribute('class');

          console.log(
            `📱 Body class: ${
              bodyClass ?? '(none)'
            }`,
          );

          if (
            bodyClass?.includes(
              'ui-exchange-compact',
            )
          ) {
            mobileVersion = 'v2';
            break;
          }

          if (
            bodyClass?.includes(
              'ui-skin-v3',
            )
          ) {
            mobileVersion = 'v3';
            break;
          }

          if (
            bodyClass?.includes(
              'ui-skin-v1',
            )
          ) {
            mobileVersion = 'v1';
            break;
          }

          await page.waitForTimeout(250);
        }

        // ==========================================
        // Make sure version was detected
        // ==========================================

        expect(
          mobileVersion,
          'Mobile UI version could not be detected',
        ).not.toBeNull();

        console.log(
          `📱 DEPLOYED MOBILE VERSION: ${
            mobileVersion!.toUpperCase()
          }`,
        );

        // ==========================================
        // Create correct POM
        // ==========================================

        const landingPage =
          MobileLandingPageFactory.create(
            page,
            mobileVersion!,
          );

        console.log(
          `🔧 Using Mobile Landing Page ${
            mobileVersion!.toUpperCase()
          } POM`,
        );

        // ==========================================
        // Validate landing page
        // ==========================================

        await landingPage.verifyInitialLandingPageComponents();

        // ==========================================
        // Calculate ready time
        // ==========================================

        const loadTime =
          Date.now() - startTime;

        console.log('');
        console.log(
          `📱⏱ Mobile Initial Demo UI Ready Time: ` +
          `${(loadTime / 1000).toFixed(3)} s`,
        );

        // ==========================================
        // Performance
        // ==========================================

        const performanceTarget = 1500;

        if (loadTime <= performanceTarget) {
          console.log(
            `✅ Performance PASSED: ` +
            `${(loadTime / 1000).toFixed(3)}s <= 1.5s`,
          );
        } else {
          console.warn(
            `⚠️ Performance WARNING: expected <= 1.5s ` +
            `but took ${(loadTime / 1000).toFixed(3)}s`,
          );
        }

        console.log('');
        console.log(
          `📱 Final Version: ${
            mobileVersion!.toUpperCase()
          }`,
        );
        console.log(
          '======================================',
        );
        console.log(
          '✅ MOBILE DEMO LANDING PAGE PERFORMANCE TEST COMPLETED',
        );
        console.log(
          '======================================',
        );
      },
    );
  },
);

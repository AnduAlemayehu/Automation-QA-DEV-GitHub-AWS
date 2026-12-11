
import {
  test as base,
  Page,
  BrowserContext,
  TestInfo,
} from '@playwright/test';

import { allure } from 'allure-playwright';

import { ENV } from '../config/env.config';

import {
  DesktopUIVersion,
  DesktopVersionDetector,
} from '../pages/desktop/version/DesktopVersionDetector';

import { createDesktopLoginPage } from '../pages/desktop/auth/DesktopLoginFactory';

import {
  MobileUIVersion,
  MobileVersionDetector,
} from '../pages/mobile/version/MobileVersionDetector';

import { createMobileLoginPage } from '../pages/mobile/MobileLoginPage';

type MobileSession = {
  page: Page;
  version: MobileUIVersion;
};

type DesktopSession = {
  page: Page;
  version: DesktopUIVersion;
};

type Fixtures = {
  desktopSession: DesktopSession;
  desktopPage: Page;
  desktopVersion: DesktopUIVersion;

  mobileSession: MobileSession;
  mobilePage: Page;
  mobileVersion: MobileUIVersion;
};

let desktopStorageState:
  | Awaited<ReturnType<BrowserContext['storageState']>>
  | undefined;

/**
 * Adds platform/version information to:
 *
 * 1. Allure suite
 * 2. Allure sub-suite
 * 3. Allure test title
 * 4. Allure parameters
 * 5. Playwright JSON annotations
 */
async function applyAllureVersionMetadata(
  testInfo: TestInfo,
  platform: 'Desktop' | 'Mobile',
  version: string,
): Promise<void> {
  const versionUpper = version.toUpperCase();

  const suiteName =
    `${platform} ${versionUpper} Testing`;

  const subSuiteName =
    `${versionUpper} UI`;

  const originalTitle =
    testInfo.title;

  console.log(
    `📊 Allure suite: ${suiteName}`,
  );

  await allure.suite(suiteName);

  await allure.subSuite(subSuiteName);

  await allure.parameter(
    'Platform',
    platform,
  );

  await allure.parameter(
    'UI Version',
    versionUpper,
  );

  testInfo.annotations.push({
    type: 'Platform',
    description: platform,
  });

  testInfo.annotations.push({
    type: 'UI Version',
    description: versionUpper,
  });

  await allure.displayName(
    `${suiteName} - ${originalTitle}`,
  );
}

export const test = base.extend<Fixtures>({

  // ============================================================
  // DESKTOP SESSION
  // ============================================================

  desktopSession: async (
    { browser },
    use,
    testInfo,
  ) => {
    const context = await browser.newContext({
      storageState: desktopStorageState,
    });

    try {
      const page = await context.newPage();

      console.log(
        `🖥 Opening: ${ENV.desktopBaseUrl}`,
      );

      await page.goto(ENV.desktopBaseUrl, {
        waitUntil: 'domcontentloaded',
      });

      // --------------------------------------------------------
      // Detect deployed desktop UI version
      // --------------------------------------------------------

      const version =
        await new DesktopVersionDetector(page).detect();

      const versionUpper =
        version.toUpperCase();

      console.log(
        `🖥 DEPLOYED DESKTOP VERSION: ${versionUpper}`,
      );

      // --------------------------------------------------------
      // Apply Desktop version metadata
      // --------------------------------------------------------

      await applyAllureVersionMetadata(
        testInfo,
        'Desktop',
        version,
      );

      // --------------------------------------------------------
      // Create version-specific login POM
      // --------------------------------------------------------

      const loginPage =
        createDesktopLoginPage(
          page,
          version,
        );

      // --------------------------------------------------------
      // Check authentication state
      // This now handles age verification internally.
      // --------------------------------------------------------

      const alreadyLoggedIn =
        await loginPage.isLoggedIn();

      if (!alreadyLoggedIn) {
        console.log(
          '🖥 Desktop login via POM...',
        );

        await loginPage.loginAndWait(
          ENV.username,
          ENV.password,
        );
      } else {
        console.log(
          '🖥 Existing desktop authenticated session detected',
        );
      }

      // --------------------------------------------------------
      // Save desktop storage state
      // --------------------------------------------------------

      desktopStorageState =
        await context.storageState();

      await use({
        page,
        version,
      });

    } finally {
      await context.close();
    }
  },

  // ============================================================
  // DESKTOP PAGE
  // ============================================================

  desktopPage: async (
    { desktopSession },
    use,
  ) => {
    await use(
      desktopSession.page,
    );
  },

  // ============================================================
  // DESKTOP VERSION
  // ============================================================

  desktopVersion: async (
    { desktopSession },
    use,
  ) => {
    await use(
      desktopSession.version,
    );
  },

  // ============================================================
  // MOBILE SESSION
  // ============================================================

  mobileSession: async (
    { browser },
    use,
    testInfo,
  ) => {
    const storagePath =
      'storageState-mobile.json';

    console.log(
      '\n================================',
    );

    console.log(
      '📱 MOBILE SESSION START',
    );

    console.log(
      '================================',
    );

    const context =
      await browser.newContext();

    try {
      const page =
        await context.newPage();

      console.log(
        `📱 Opening: ${ENV.mobileBaseUrl}`,
      );

      await page.goto(
        ENV.mobileBaseUrl,
        {
          waitUntil: 'domcontentloaded',
        },
      );

      // --------------------------------------------------------
      // Detect deployed mobile UI version
      // --------------------------------------------------------

      const versionDetector =
        new MobileVersionDetector(page);

      const version =
        await versionDetector.detect();

      const versionUpper =
        version.toUpperCase();

      console.log(
        `📱 DEPLOYED MOBILE VERSION: ${versionUpper}`,
      );

      // --------------------------------------------------------
      // Apply Mobile version metadata
      // --------------------------------------------------------

      await applyAllureVersionMetadata(
        testInfo,
        'Mobile',
        version,
      );

      // --------------------------------------------------------
      // Create version-specific login POM
      // --------------------------------------------------------

      const loginPage =
        createMobileLoginPage(
          page,
          version,
        );

      // --------------------------------------------------------
      // Check existing authentication
      // --------------------------------------------------------

      const alreadyLoggedIn =
        await loginPage.isLoggedIn();

      if (alreadyLoggedIn) {
        console.log(
          '🔐 Existing authenticated session detected; skipping login',
        );
      } else {
        console.log(
          '📱 No authenticated session detected',
        );

        console.log(
          `🔐 Starting ${versionUpper} login flow...`,
        );

        await loginPage.loginAndWait(
          ENV.username,
          ENV.password,
        );

        await context.storageState({
          path: storagePath,
        });

        console.log(
          '💾 Mobile storage state saved',
        );
      }

      await use({
        page,
        version,
      });

    } finally {
      await context.close();

      console.log(
        '================================',
      );

      console.log(
        '📱 MOBILE SESSION END',
      );

      console.log(
        '================================\n',
      );
    }
  },

  // ============================================================
  // MOBILE PAGE
  // ============================================================

  mobilePage: async (
    { mobileSession },
    use,
  ) => {
    await use(
      mobileSession.page,
    );
  },

  // ============================================================
  // MOBILE VERSION
  // ============================================================

  mobileVersion: async (
    { mobileSession },
    use,
  ) => {
    await use(
      mobileSession.version,
    );
  },
});

export { expect } from '@playwright/test';

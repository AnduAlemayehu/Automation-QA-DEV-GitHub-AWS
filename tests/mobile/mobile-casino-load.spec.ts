import { test } from "../../fixtures/auth.fixture";

import { createMobileMenuLoader } from "../../pages/mobile/MobileMenuLoaderPage";

test("📱 Mobile - Casino Load Performance", async ({
  mobilePage,
  mobileVersion,
}) => {
  console.log("\n==============================");

  console.log("🎰 CASINO LOAD PERFORMANCE TEST");

  console.log(`📱 UI VERSION: ${mobileVersion.toUpperCase()}`);

  console.log("==============================");

  // ----------------------------------------------------------
  // Create the POM according to the deployed UI version
  // ----------------------------------------------------------

  const page = createMobileMenuLoader(mobilePage, mobileVersion);

  // ----------------------------------------------------------
  // Same scenario regardless of UI version
  // ----------------------------------------------------------

  await page.measureCasinoLoad();

  console.log("\n==============================");

  console.log("✅ CASINO LOAD TEST COMPLETED");

  console.log(`📱 VERSION: ${mobileVersion.toUpperCase()}`);

  console.log("==============================\n");
});

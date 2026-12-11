import { test } from "../../fixtures/auth.fixture";

import { createMobileBetslipSettingsPage } from "../../pages/mobile/MobileBetslipSettingsPage";

test.describe("📱 Mobile - Betslip Settings Update → Verify → Revert Test", () => {
  test("Validate Betslip Settings update, verification and revert", async ({
    mobilePage,
    mobileVersion,
  }) => {
    console.log("\n================================");
    console.log("⚙️ BETSLIP SETTINGS TEST");
    console.log("================================");

    console.log(
      `📱 Running Betslip Settings test against ${mobileVersion.toUpperCase()}`,
    );

    const betslip = createMobileBetslipSettingsPage(mobilePage, mobileVersion);
    const appOrigin = new URL(mobilePage.url()).origin;

    // ==========================================
    // OPEN SETTINGS
    // ==========================================

    await test.step("Open Betslip Settings", async () => {
      await betslip.openSettings();
    });

    // ==========================================
    // UPDATE SETTINGS
    // ==========================================

   

  await test.step("Update Betslip Settings", async () => {

  await betslip.setPersistence("Keep");

  await betslip.setFlashMode("Disable");

  await betslip.setAppearance("Traditional Betslip");

  await mobilePage.locator("#ion-input-5").click();

  await betslip.save();

  await betslip.verifySuccessMessage();
});

    // ==========================================
    // REOPEN SETTINGS
    // ==========================================

    await test.step("Reopen Betslip Settings", async () => {
      await mobilePage.goto(appOrigin);

      await betslip.openSettings();
    });

    // ==========================================
    // VERIFY UPDATED VALUES
    // ==========================================

    await test.step("Verify updated Betslip Settings", async () => {
      await betslip.verifyFlashMode("Disable");

      await betslip.verifyPersistence("Keep");

      await betslip.verifyAppearance("Traditional Betslip");
    });

    // ==========================================
    // REVERT SETTINGS
    // ==========================================

    await test.step("Revert Betslip Settings", async () => {
      await betslip.setFlashMode("Enable");

      await betslip.setPersistence("Cancel");

      await betslip.setAppearance("One-Click-Betting Betslip");

      await mobilePage.locator("#ion-input-6").click();

      await betslip.save();

      // await betslip.verifySuccessMessage();
    });

    // ==========================================
    // FINAL VERIFY
    // ==========================================

    await test.step("Verify reverted Betslip Settings", async () => {
      await mobilePage.goto(
        new URL("/bet-slip-settings", appOrigin).toString(),
      );

      await betslip.verifyFlashMode("Enable");

      await betslip.verifyPersistence("Cancel");

      await betslip.verifyAppearance("One-Click-Betting Betslip");
    });

    console.log("\n================================");
    console.log("✅ BETSLIP SETTINGS TEST COMPLETED");
    console.log("================================\n");
  });
});

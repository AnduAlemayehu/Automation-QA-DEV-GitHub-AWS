
import { test } from "../../fixtures/auth.fixture";
import { MobileTabSwitchPageFactory } from "../../pages/mobile/MobileTabSwitchPage";

test(
  "📱 Mobile - Home Tabs Switching Speed (POM)",
  async ({ mobilePage, mobileVersion }) => {
    test.setTimeout(120000);

    const homePage = MobileTabSwitchPageFactory.create(
      mobilePage,
      mobileVersion
    );

    console.log("\n==============================");
    console.log("📱 TAB SWITCH TEST STARTED");
    console.log(`📱 UI VERSION: ${mobileVersion.toUpperCase()}`);
    console.log("==============================");

    // ============================================
    // TABS
    // ============================================

    const tabs = [
      "CRICKET",
      "SOCCER",
      "TENNIS",
      "HORSE",
    ];

    // ============================================
    // MEASURE EACH TAB
    // ============================================

    for (const tab of tabs) {
      const duration =
        await homePage.measureTabSwitch(tab);

      if (duration >= 6000) {
        console.warn(
          `⚠️ Tab "${tab}" took ` +
          `${(duration / 1000).toFixed(2)} s ` +
          `to load, which exceeds the 6-second threshold.`
        );
      }
    }

    console.log("\n==============================");
    console.log("✅ TAB SWITCH TEST COMPLETED");
    console.log("==============================\n");
  }
);


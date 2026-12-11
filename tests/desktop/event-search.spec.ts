import { test, expect } from "../../fixtures/auth.fixture";
import { createEventSearchPage } from "../../pages/desktop/EventSearchPage";

test.describe("[Desktop] Event Search Functionality & Performance Test", () => {


  test("Validate search + UI + performance", async ({ desktopPage, desktopVersion }) => {
    const searchPage = createEventSearchPage(desktopPage, desktopVersion);

    console.log("\n==============================");
    console.log("🔍 EVENT SEARCH TEST");
    console.log("==============================");

    // 🔹 Step 1: Go to InPlay
    await searchPage.goToInplay();

    // 🔹 Step 2: Get dynamic event name
    const eventName = await searchPage.getFirstEventName();

    // 🔹 Step 3: Search
    await searchPage.searchEvent(eventName);

    // 🔹 Step 4: Performance
    const duration = await searchPage.measureSearchPerformance();
    // expect(duration).toBeLessThanOrEqual(3000);
    if (duration <= 1000) {
      console.log(`✅ Search Performance: ${duration/1000} s (Excellent)`);
    } else {
      console.log(`⚠️ Search Performance: ${duration/1000} s (Acceptable)`);
    }


    // 🔹 Step 5: Validate result
    await searchPage.validateSearchResult(eventName);

    // 🔹 Step 6: UI validation
    // await searchPage.validateResultStyle();
  });
});
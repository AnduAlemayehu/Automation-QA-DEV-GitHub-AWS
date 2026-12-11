import { test } from "../../fixtures/auth.fixture";
import { MobileCoreSportsMenuFactory } from "../../pages/mobile/MobileCoreSportsMenuPage";

test.describe("Mobile - Core Sports Display - Left drawable Test", () => {
  test("User should see 6 core sports after login", async ({
    mobilePage,
    mobileVersion,
  }) => {
    const coreSportsMenuPage = MobileCoreSportsMenuFactory.create(
      mobilePage,
      mobileVersion,
    );

    const coreSports = [
      "Cricket",
      "Soccer",
      "Tennis",
      "Horse Racing",
      "Greyhound Racing",
      "Basketball",
    ];

    console.log(
      `📱 Core Sports test running against ${mobileVersion.toUpperCase()}`,
    );

    await coreSportsMenuPage.verifyCoreSportsDisplayed(coreSports);
  });
});

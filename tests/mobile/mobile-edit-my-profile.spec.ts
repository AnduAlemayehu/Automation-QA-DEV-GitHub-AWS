import { test } from "../../fixtures/auth.fixture";
import { MobileMyProfileFactory } from "../../pages/mobile/MobileMyProfilePage";

import profileData from "../../data/mobileProfileData.json";

test.describe("Mobile - My Profile Page", () => {
  test("User should edit and save profile changes successfully", async ({
    mobilePage,
    mobileVersion,
  }) => {
    const myProfilePage = MobileMyProfileFactory.create(
      mobilePage,
      mobileVersion,
    );

    console.log(
      `📱 My Profile test running against ${mobileVersion.toUpperCase()}`,
    );

    await myProfilePage.open();

    await myProfilePage.updateProfile(profileData.validProfileUpdate as any);

    await myProfilePage.verifyProfileSaved(
      profileData.validProfileUpdate.phone,
    );
  });
});

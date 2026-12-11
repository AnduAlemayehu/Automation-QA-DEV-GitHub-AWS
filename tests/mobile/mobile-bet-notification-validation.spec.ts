import { test, expect } from "../../fixtures/auth.fixture";
import { MobileBetNotificationFactory } from "../../pages/mobile/MobileBetNotificationPage";

test.describe("[Mobile] Bet Placement Notification Validation", () => {
  test(
    "Validate matched bet notification",
    async ({ mobilePage, mobileVersion }) => {
      test.setTimeout(180000);

      console.log("\n================================");
      console.log("📱 BET PLACEMENT NOTIFICATION VALIDATION");
      console.log("================================");

      const notificationPage = MobileBetNotificationFactory.create(
        mobilePage,
        mobileVersion,
      );

      await test.step(
        "Verify mobile bet notification page",
        async () => {
          await notificationPage.verifyPageLoaded();
        },
      );

      await test.step("Navigate to In Play", async () => {
        await notificationPage.navigateToInPlay();
      });

      console.log("\n🎯 Validating Matched Bet Notification");

      const matchedNotification = await test.step(
        "Place matched bet",
        async () => {
          return notificationPage.placeNormalBetAndGetNotification();
        },
      );

      console.log(`📢 Received: ${matchedNotification}`);

      await test.step(
        "Validate matched bet notification",
        async () => {
          const isRiskRestriction =
            notificationPage.isExpectedRiskRestriction(matchedNotification);

          const isMatched = /Bet\s+Placed\s+and\s+Matched/i.test(
            matchedNotification,
          );

          // A risk restriction is an accepted backend response for this test.
          // An unmatched response is deliberately not accepted as matched.
          expect(
            isMatched || isRiskRestriction,
            [
              "Expected a matched-bet notification, but received:",
              matchedNotification,
              "The selected market produced an unmatched result.",
              "Use a market with matching liquidity or a controlled test fixture.",
            ].join(" "),
          ).toBeTruthy();

          if (isRiskRestriction) {
            console.log(
              "✅ Risk Percent > 100 accepted as expected backend response",
            );
          } else {
            console.log("✅ Correct matched notification displayed");
          }
        },
      );

      console.log("\n================================");
      console.log("✅ MATCHED BET TEST COMPLETED");
      console.log("================================");
    },
  );
});

/*
 * Keep unmatched validation as a separate test once the supported UI flow for
 * changing the odd has been implemented. Do not call the unmatched flow from
 * the matched-bet test because it changes the meaning of that test.
 *
 * Example:
 *
 * test(
 *   "Validate unmatched bet notification",
 *   async ({ mobilePage, mobileVersion }) => {
 *     test.setTimeout(180000);
 *
 *     const notificationPage = MobileBetNotificationFactory.create(
 *       mobilePage,
 *       mobileVersion,
 *     );
 *
 *     await notificationPage.verifyPageLoaded();
 *     await notificationPage.navigateToInPlay();
 *
 *     const prepared = await notificationPage.prepareUnmatchedBet();
 *
 *     test.skip(
 *       !prepared,
 *       "Unmatched-bet UI is not available because the odd field is readonly.",
 *     );
 *
 *     const unmatchedNotification =
 *       await notificationPage.placeUnmatchedBetAndGetNotification();
 *
 *     test.skip(
 *       !unmatchedNotification,
 *       "The supported unmatched-bet interaction is not configured yet.",
 *     );
 *
 *     expect(
 *       notificationPage.isAcceptedUnmatchedBetResponse(
 *         unmatchedNotification,
 *       ),
 *       `Unexpected unmatched-bet notification: ${unmatchedNotification}`,
 *     ).toBeTruthy();
 *   },
 * );
 */

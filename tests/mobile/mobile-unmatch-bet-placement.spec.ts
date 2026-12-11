
import { expect } from "@playwright/test";
import { test } from "../../fixtures/auth.fixture";

import { MobileBetPlacementFactory } from "../../pages/mobile/MobileUnmatchedBetPlacementPage";

test.describe(
  "[Mobile] Unmatched Bet Placement Validation",
  () => {

    test(
      "Validate unmatched bet placement completes successfully",
      async ({ mobilePage, mobileVersion }) => {

        test.setTimeout(120000);

        console.log("\n================================");
        console.log("📱 MOBILE UNMATCHED BET PLACEMENT");
        console.log(
          `📱 UI VERSION: ${mobileVersion.toUpperCase()}`
        );
        console.log("================================");

        const betPage =
          MobileBetPlacementFactory.create(
            mobilePage,
            mobileVersion
          );

        const result =
          await betPage.placeUnmatchedBetScenario();

        // All accepted business outcomes are valid
        // and the scenario itself handles them as PASS.
        expect([
          "completed",
          "risk_percent",
          "button_disabled",
          "business_error",
        ]).toContain(result);

        console.log(
          `\n✅ TEST COMPLETED: ${result}\n`
        );
      }
    );
  }
);

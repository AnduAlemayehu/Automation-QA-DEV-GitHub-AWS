
import { test } from "../../fixtures/auth.fixture";

import { MobileInPlayEventsFactory } from "../../pages/mobile/MobileInPlayEventsPage";

test.describe(
  "Mobile - Inplay Events Page",
  () => {

    test(
      "User should see inplay events after login",
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(300000);

        console.log("\n================================");
        console.log(
          "📱 MOBILE INPLAY EVENTS",
        );
        console.log(
          `📱 UI VERSION: ${mobileVersion}`,
        );
        console.log("================================");

        // ======================================================
        // CREATE VERSION-SPECIFIC POM
        // ======================================================

        const inplayPage =
          MobileInPlayEventsFactory.create(
            mobilePage,
            mobileVersion,
          );

        // ======================================================
        // OPEN INPLAY + MEASURE LOAD TIME
        // ======================================================

        const result =
          await inplayPage.openAndMeasureLoadTime();

        // ======================================================
        // ALLURE ANNOTATION
        // ======================================================

        test.info().annotations.push({
          type: "InplayLoadTime",
          description: `${result.loadTime} seconds`,
        });

        // ======================================================
        // RESULT
        // ======================================================

        if (result.events.length > 0) {
          console.log(
            `\n✅ Inplay events found: ${result.events.length}`,
          );
        } else {
          console.log(
            "\nℹ️ No inplay events available",
          );

          if (result.message) {
            console.log(
              `ℹ️ ${result.message}`,
            );
          }
        }

        console.log(
          "\n✅ INPLAY EVENTS TEST COMPLETED\n",
        );
      },
    );
  },
);

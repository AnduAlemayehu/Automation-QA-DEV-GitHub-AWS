import { test } from "../../fixtures/auth.fixture";

import { createInPlayEventsPage } from "../../pages/desktop/InPlayEventsPage";

test.describe(
  "[Desktop] In-Play Events Page",
  () => {
    test(
      "opens the In-Play page and measures event load time",
      async ({
        desktopPage,
        desktopVersion,
      }) => {
        console.log("\n================================");
        console.log(
          "🖥 DESKTOP IN-PLAY EVENTS TEST",
        );
        console.log("================================\n");

        console.log(
          `🖥 Running against ${desktopVersion.toUpperCase()} UI`,
        );

        const inPlayPage =
          createInPlayEventsPage(
            desktopPage,
            desktopVersion,
          );

        const loadTime =
          await test.step(
            `Open In-Play page using ${desktopVersion.toUpperCase()} UI`,
            async () => {
              return inPlayPage.openAndMeasureLoadTime();
            },
          );

        console.log(
          `⚡ In-Play events load time: ${loadTime} seconds`,
        );

        console.log("\n================================");
        console.log(
          `✅ ${desktopVersion.toUpperCase()} IN-PLAY TEST COMPLETED`,
        );
        console.log("================================\n");
      },
    );
  },
);

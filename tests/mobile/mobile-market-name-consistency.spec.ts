
import { test } from "../../fixtures/auth.fixture";

import { MobileMarketNameConsistencyFactory } from "../../pages/mobile/MobileMarketNameConsistencyPage";

test.describe(
  "[Mobile] Market Name Consistency Validation",
  () => {

    test(
      "Validate event, market and team names consistency",
      async ({
        mobilePage,
        mobileVersion,
      }) => {

        test.setTimeout(180000);

        console.log("\n================================");
        console.log(
          "📱 MARKET NAME CONSISTENCY TEST",
        );
        console.log(
          `📱 UI VERSION: ${mobileVersion}`,
        );
        console.log("================================");

        const page =
          MobileMarketNameConsistencyFactory.create(
            mobilePage,
            mobileVersion,
          );

        await page.marketNameConsistencyScenario();

        console.log(
          "\n✅ MARKET NAME CONSISTENCY TEST COMPLETED\n",
        );
      },
    );

  },
);

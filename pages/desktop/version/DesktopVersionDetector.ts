import { Page } from "@playwright/test";

export type DesktopUIVersion = "v1" | "v2" | "v3";

export class DesktopVersionDetector {
  constructor(private readonly page: Page) {}

  async detect(): Promise<DesktopUIVersion> {
    const timeoutMs = 30_000;
    const pollingIntervalMs = 250;
    const deadline = Date.now() + timeoutMs;

    let lastBodyClass = "";

    console.log(
      "🖥 Waiting for desktop UI version markers...",
    );

    while (Date.now() < deadline) {
      const body = this.page.locator("body");
      const bodyClass = (await body.getAttribute("class")) ?? "";
      lastBodyClass = bodyClass;

      const classes = bodyClass
        .split(/\s+/)
        .filter(Boolean);

      const v2BodyMarker =
        classes.includes("skin-v2-active");

      const v3BodyMarker =
        classes.includes("skin-v3-active");

      const v3HeaderMarker =
        (await this.page
          .locator(".header-v3-container")
          .count()) > 0;

      const v3TopTierMarker =
        (await this.page
          .locator(".v3-top-tier")
          .count()) > 0;

      const v2HeaderMarker =
        (await this.page
          .locator(".header-v2-container")
          .count()) > 0;

      const v2TopTierMarker =
        (await this.page
          .locator(".v2-top-tier")
          .count()) > 0;

      const v1HeaderMarker =
        (await this.page
          .locator(".header-wrapper")
          .count()) > 0;

      const v1LoginMarker =
        (await this.page
          .getByRole("textbox", { name: "Username" })
          .count()) > 0;

      console.log(
        [
          `🖥 URL: ${this.page.url()}`,
          `body="${bodyClass}"`,
          `v3Body=${v3BodyMarker}`,
          `v3Header=${v3HeaderMarker}`,
          `v3TopTier=${v3TopTierMarker}`,
          `v2Body=${v2BodyMarker}`,
          `v2Header=${v2HeaderMarker}`,
          `v2TopTier=${v2TopTierMarker}`,
          `v1Header=${v1HeaderMarker}`,
          `v1Login=${v1LoginMarker}`,
        ].join(" | "),
      );

      if (
        v3BodyMarker ||
        v3HeaderMarker ||
        v3TopTierMarker
      ) {
        console.log("🖥 Desktop UI Version detected: V3");

        return "v3";
      }

      // Check V2 before V1 because the page may initially expose
      // skin-classic-active before the application finishes loading.
      if (
        v2BodyMarker ||
        v2HeaderMarker ||
        v2TopTierMarker
      ) {
        console.log(
          "🖥 Desktop UI Version detected: V2",
        );

        return "v2";
      }

      // Only classify as V1 when a definitive V1 element exists.
      // Do not rely on skin-classic-active alone.
      if (
        classes.includes("skin-classic-active") &&
        (v1HeaderMarker || v1LoginMarker)
      ) {
        console.log(
          "🖥 Desktop UI Version detected: V1",
        );

        return "v1";
      }

      await this.page.waitForTimeout(
        pollingIntervalMs,
      );
    }

    throw new Error(
      [
        "Unable to detect Desktop UI version after waiting",
        `${timeoutMs}ms.`,
        `URL: ${this.page.url()}`,
        `Last body class: ${lastBodyClass || "(none)"}`,
        "Expected V3 markers: skin-v3-active, .header-v3-container, or .v3-top-tier.",
        "Expected V2 markers: skin-v2-active, .header-v2-container, or .v2-top-tier.",
      ].join(" "),
    );
  }
}

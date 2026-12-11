import type { Page } from "@playwright/test";

import type { DesktopUIVersion } from "./DesktopVersionDetector";

type DesktopPageConstructor<T> = new (page: Page) => T;

export function createDesktopVersionedPage<T>(
  page: Page,
  version: DesktopUIVersion,
  V1Page: DesktopPageConstructor<T>,
  V2Page: DesktopPageConstructor<T>,
): T {
  switch (version) {
    case "v1":
      return new V1Page(page);
    case "v2":
      return new V2Page(page);
    case "v3":
      console.log(
        "🖥 Desktop V3 page object fallback: reusing V2 implementation",
      );
      return new V2Page(page);
    default:
      throw new Error(`Unsupported Desktop UI version: ${version}`);
  }
}

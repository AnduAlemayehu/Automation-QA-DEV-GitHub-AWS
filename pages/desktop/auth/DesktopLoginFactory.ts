import { Page } from "@playwright/test";

import {
  DesktopUIVersion,
} from "../version/DesktopVersionDetector";

import { DesktopLoginBasePage } from "./DesktopLoginBasePage";
import { DesktopLoginV1Page } from "./DesktopLoginV1Page";
import { DesktopLoginV2Page } from "./DesktopLoginV2Page";
import { DesktopLoginV3Page } from "./DesktopLoginV3Page";

export function createDesktopLoginPage(
  page: Page,
  version: DesktopUIVersion,
): DesktopLoginBasePage {
  switch (version) {
    case "v1":
      return new DesktopLoginV1Page(page);

    case "v2":
      return new DesktopLoginV2Page(page);

    case "v3":
      return new DesktopLoginV3Page(page);

    default:
      throw new Error(
        `Unsupported Desktop UI version: ${version}`,
      );
  }
}
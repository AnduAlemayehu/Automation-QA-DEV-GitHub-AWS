import { DesktopLoginV2Page } from "./DesktopLoginV2Page";

export class DesktopLoginV3Page extends DesktopLoginV2Page {
  protected override async handleBeforeLogin(): Promise<void> {
    console.log("🔐 Desktop V3 login flow (using V2 behavior)");
    await super.handleBeforeLogin();
  }
}

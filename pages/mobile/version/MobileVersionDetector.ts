import { Page } from '@playwright/test';

export type MobileUIVersion = 'v1' | 'v2' | 'v3';

export class MobileVersionDetector {
  constructor(private readonly page: Page) {}

  async detect(): Promise<MobileUIVersion> {
    await this.page.locator('body').waitFor({
      state: 'visible',
      timeout: 15_000,
    });

    const versionHandle = await this.page.waitForFunction(
      () => {
        const elements = [
          document.documentElement,
          document.body,
        ].filter(Boolean);

        for (const element of elements) {
          const classes = Array.from(element.classList);

          if (classes.includes('ui-skin-v1')) {
            return 'v1';
          }

          if (classes.includes('ui-skin-v2')) {
            return 'v2';
          }

          if (classes.includes('ui-skin-v3')) {
            return 'v3';
          }
        }

        const attributes = [
          document.documentElement.getAttribute('data-ui-version'),
          document.body?.getAttribute('data-ui-version'),
          document.documentElement.getAttribute('data-version'),
          document.body?.getAttribute('data-version'),
        ];

        for (const value of attributes) {
          if (value === 'v1' || value === 'v2' || value === 'v3') {
            return value;
          }
        }

        return null;
      },
      undefined,
      {
        timeout: 15_000,
      },
    );

    const version =
      await versionHandle.jsonValue() as MobileUIVersion | null;

    await versionHandle.dispose();

    if (version) {
      console.log(
        `📱 Mobile UI Version detected: ${version.toUpperCase()}`,
      );

      return version;
    }

    const diagnostics = await this.getDiagnostics();

    throw new Error(
      [
        'Unable to detect Mobile UI version.',
        'No supported version marker was found.',
        `URL: ${diagnostics.url}`,
        `HTML class: ${diagnostics.htmlClass || '(none)'}`,
        `Body class: ${diagnostics.bodyClass || '(none)'}`,
        `Body data attributes: ${
          diagnostics.bodyDataAttributes || '(none)'
        }`,
      ].join('\n'),
    );
  }

  private async getDiagnostics() {
    return this.page.evaluate(() => {
      const html = document.documentElement;
      const body = document.body;

      const getDataAttributes = (element: Element | null) => {
        if (!element) {
          return '';
        }

        return Array.from(element.attributes)
          .filter((attribute) =>
            attribute.name.startsWith('data-'),
          )
          .map(
            (attribute) =>
              `${attribute.name}="${attribute.value}"`,
          )
          .join(' ');
      };

      return {
        url: window.location.href,
        htmlClass: html.className,
        bodyClass: body?.className ?? '',
        bodyDataAttributes: getDataAttributes(body),
      };
    });
  }
}

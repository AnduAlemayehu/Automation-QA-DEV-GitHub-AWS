import { test as base } from '@playwright/test';
import { ENV } from '../config/env.config';
import { DemoAccountLoginPage } from '../pages/desktop/DemoAccountLoginPage';
import { MobileDemoAccountLoginPage } from '../pages/mobile/MobileDemoAccountLoginPage';
import fs from 'fs';
export const test = base.extend({
    // 🖥 DESKTOP
    desktopPage: async ({ browser }, use) => {
        const storagePath = 'storageState-desktop.json';
        const context = await browser.newContext({
            storageState: fs.existsSync(storagePath) ? storagePath : undefined,
        });
        const page = await context.newPage();
        const loginPage = new DemoAccountLoginPage(page);
        await loginPage.navigate(ENV.desktopBaseUrl);
        if (page.url().includes('app')) {
            console.log('🖥 Desktop login via POM...');
            await loginPage.loginAndWait(ENV.username, ENV.password);
            await context.storageState({ path: storagePath });
        }
        await use(page);
        await context.close();
    },
    // 📱 MOBILE
    mobilePage: async ({ browser }, use) => {
        const storagePath = 'storageState-mobile.json';
        const context = await browser.newContext({
            storageState: fs.existsSync(storagePath) ? storagePath : undefined,
            // viewport: { width: 400, height: 812 },
            // userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)',
        });
        const page = await context.newPage();
        const loginPage = new MobileDemoAccountLoginPage(page);
        await loginPage.navigate(ENV.mobileBaseUrl);
        if (page.url().includes('home')) {
            console.log('📱 Mobile login via POM...');
            await loginPage.loginAndWait(ENV.username, ENV.password);
            await context.storageState({ path: storagePath });
        }
        await use(page);
        await context.close();
    },
});
export { expect } from '@playwright/test';

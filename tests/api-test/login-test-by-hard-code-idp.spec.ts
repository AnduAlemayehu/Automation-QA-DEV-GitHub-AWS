import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.goto('https://d.shivajiexchange.com/app/main/(content:home/highlights/4//navigation:sports)');
  await page.getByRole('button', { name: 'YES' }).click();
  await page.getByRole('textbox', { name: 'Username' }).click();
  await page.getByRole('textbox', { name: 'Username' }).fill('B6553');
  await page.getByRole('textbox', { name: 'Password' }).click();
  await page.getByRole('textbox', { name: 'Password' }).fill('Mango@1234');
  await page.getByRole('button', { name: 'Log In' }).click();
  await page.getByRole('link', { name: 'In-Play' }).click();
  await page.goto('https://d.shivajiexchange.com/app/main/(content:in-play/current//navigation:sports)');
});
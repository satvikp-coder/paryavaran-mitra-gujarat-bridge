import type { Page } from '@playwright/test';
import { expect, goTab, start, test } from './helpers';

async function studio(page: Page, district: string, taluka: string | null, issue = 'industrial-pollution') {
  await page.locator('#studio-district').selectOption(district);
  await expect(page.locator('#studio-taluka option').nth(1)).toBeAttached();
  if (taluka) await page.locator('#studio-taluka').selectOption(taluka);
  await page.locator('#studio-issue').selectOption(issue);
}
const chosen = (page: Page) => page.locator('#studio-authority option:checked');

test('dual-office districts never pre-select an office for an unmapped place', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await studio(page, 'gj-kutch', null);
  await expect(page.locator('#studio-taluka')).toHaveValue('');
  await expect(page.locator('#studio-authority')).toHaveValue('');
  await studio(page, 'gj-kutch', 'mundra');
  await expect(chosen(page)).toContainText(/East|પૂર્વ|Gandhidham/);
  await studio(page, 'gj-kutch', 'rapar');
  await expect(page.locator('#studio-authority')).toHaveValue('');
  await studio(page, 'gj-bharuch', 'ankleshwar');
  await expect(chosen(page)).toContainText('Ankleshwar');
  await studio(page, 'gj-bharuch', 'jhagadia');
  await expect(page.locator('#studio-authority')).toHaveValue('');
  await studio(page, 'gj-valsad', 'umbergaon');
  await expect(chosen(page)).toContainText('Sarigam');
  await studio(page, 'gj-valsad', 'pardi');
  await expect(page.locator('#studio-authority')).toHaveValue('');
});

test('Vatva PIN 382445 reaches GPCB East, and Vav-Tharad is the 34th district', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  expect(await page.locator('#router-district-select option').count()).toBe(34);
  await page.getByRole('button', { name: /PIN/ }).first().click();
  await page.locator('#router-pin-input').fill('382445');
  await expect(page.locator('main')).toContainText(/GPCB[^\n]*East/);
  await page.getByRole('button', { name: /District & Taluka/ }).click();
  await page.locator('#router-district-select').selectOption('gj-vav-tharad');
  await page.getByRole('button', { name: /River, Pond/ }).click();
  await expect(page.locator('main')).toContainText('Collector');
});

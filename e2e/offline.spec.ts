import { expect, goTab, start, test } from './helpers';

// Without signal the browser itself logs requests for districts that were never opened, and for
// type that loads on demand (the Gujarati letter font, for someone who has only read English).
test.use({ expectedErrors: [/Failed to load resource: net::ERR_\w+ .*(\/data\/districts\/|fonts\.googleapis\.com\/css2\?family=Noto)/] });

test('a visited district, the offline pill and the tracker survive a reload with no signal', async ({ page, context }) => {
  await start(page);
  await goTab(page, 'router');
  await expect(page.locator('main')).toContainText('GPCB Regional');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(async () => Boolean(await caches.match(`${location.origin}/data/districts/gj-panchmahal.json`))))
    .toBe(true);
  const contact = '02672-242800';
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('pm-fonts-v1')).keys()).filter((r) => r.url.includes('.woff2')).length))
    .toBeGreaterThan(0);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'Offline Mode' })).toBeVisible();
  await goTab(page, 'router');
  await expect(page.locator('main')).toContainText('GPCB Regional');
  await page.getByRole('button', { name: /River, Pond/ }).click();
  await expect(page.locator('main')).toContainText(contact);
  await goTab(page, 'draft');
  await expect(page.locator('#studio-district')).toHaveValue('gj-panchmahal');
  await goTab(page, 'boards');
  await page.locator('#tab-tracker').click();
  await expect(page.locator('#panel-boards')).toBeVisible();
  await expect(page.locator('#panel-boards')).not.toContainText('could not be loaded');
  await context.setOffline(false);
  await expect(page.getByRole('status').filter({ hasText: 'Offline Mode' })).toHaveCount(0);
});

test('once opened with signal, the whole Board 03 directory also works without it', async ({ page, context }) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await goTab(page, 'boards');
  await expect(page.locator('#panel-boards')).toContainText('Authority Verification Ledger');
  await expect
    .poll(() => page.evaluate(async () => (await Promise.all((await caches.keys()).filter((n) => n.startsWith('pm-data-')).map(async (n) => (await (await caches.open(n)).keys()).length)))[0]))
    .toBe(34);
  await context.setOffline(true);
  await page.reload();
  await goTab(page, 'boards');
  await expect(page.locator('#panel-boards')).toContainText('Authority Verification Ledger');
});

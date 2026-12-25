import { expect, goTab, start, test } from './helpers';

// Without signal the browser itself logs requests for districts that were never opened, and for
// type that loads on demand: a script or style (italic, say) first shown after the signal is gone.
// Fonts that were requested online are checked separately below.
test.use({ expectedErrors: [/Failed to load resource: net::ERR_\w+ .*(\/data\/districts\/|fonts\.googleapis\.com\/css2\?family=Noto|fonts\.gstatic\.com\/)/] });

test('a visited district, the offline pill and the tracker survive a reload with no signal', async ({ page, context }) => {
  await start(page);
  await goTab(page, 'router');
  await expect(page.locator('main')).toContainText('GPCB Regional');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(async () => Boolean(await caches.match(`${location.origin}/data/districts/gj-panchmahal.json`))))
    .toBe(true);
  const contact = '02672-242800';
  // Every font the page has asked for must reach the offline copy, not just the first.
  await expect
    .poll(() => page.evaluate(async () => {
      await document.fonts.ready;
      const asked = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith('https://fonts.gstatic.com/'));
      const cache = await caches.open('pm-fonts-v1');
      const missing = [];
      for (const url of asked) if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url);
      return asked.length > 0 ? missing : ['no font requested yet'];
    }), { timeout: 20_000 })
    .toEqual([]);

  const fetched = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith('https://fonts.gstatic.com/')));
  const lost: string[] = [];
  page.on('console', (m) => {
    const where = `${m.text()} ${m.location().url}`;
    if (m.type() === 'error' && fetched.some((url) => where.includes(url))) lost.push(where);
  });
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
  expect(lost).toEqual([]);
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

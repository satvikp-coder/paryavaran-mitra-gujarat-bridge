import { readFileSync } from 'node:fs';
import { expect, goTab, start, test } from './helpers';

const sheetButtons = ['Print / Save as PDF', 'Copy Letter', 'Save to My Tracker', 'Open in Email'];

test('Ranjitnagar pollution complaint from location to tracker, flags and exports', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-panchmahal');
  await page.locator('#router-taluka-select').selectOption('ghoghamba');
  await page.locator('#router-village-input').fill('Ranjit');
  await page.getByRole('option', { name: /Ranjitnagar|Ranjit Nagar/i }).first().click();
  await expect(page.locator('main')).toContainText('GPCB Regional');
  await expect(page.locator('main')).toContainText('Where and how to submit');
  await page.getByRole('button', { name: 'Draft Legal Letter' }).first().click();

  const studio = page.locator('main');
  await expect(page.locator('#studio-district')).toHaveValue('gj-panchmahal');
  const gpcb = await page.locator('#studio-authority option', { hasText: 'GPCB' }).first().getAttribute('value');
  await page.locator('#studio-authority').selectOption(gpcb!);
  const description = page.locator('main textarea').first();

  const assertBlocked = async () => {
    for (const name of sheetButtons) await expect(page.getByRole('button', { name })).toBeDisabled();
    await expect(page.locator('main a[href^="mailto:"][href*="body="]')).toHaveCount(0);
    await expect(page.locator('main a[href*="wa.me"][href*="text="]')).toHaveCount(0);
    await expect(page.locator('main a[href^="mailto:paryavaranmitra"]')).toHaveCount(0);
    // Ctrl+P: the sheet must be left off the printed page.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('printable-letter-preview')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
  };
  await expect(page.locator('main input[type=date]')).toHaveValue('');
  await assertBlocked();
  await page.getByRole('button', { name: /Realistic Example/ }).click();
  await expect(studio).toContainText('Replace the example text');
  await assertBlocked();

  await description.fill('Dark smoke and red water from a unit beside the Ranjitnagar stream, seen on 3 May after sunset.');
  await expect(page.getByRole('button', { name: 'Copy Letter' })).toBeEnabled();
  const letter = page.getByTestId('printable-letter-preview');
  await expect(letter).toContainText('Water Act 1974');
  await expect(letter).toContainText('પ્રતિ');
  await expect(letter).toContainText('Ranjit');
  await page.emulateMedia({ media: 'print' });
  await expect(letter).toBeVisible();
  await page.emulateMedia({ media: 'screen' });

  await page.getByRole('button', { name: 'Save to My Tracker' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pm_tracked_cases_v1') ?? '[]').length)).toBe(1);

  await goTab(page, 'boards');
  await page.locator('#tab-tracker').click();
  await page.locator('#panel-boards select').first().selectOption({ index: 1 });
  await page.getByPlaceholder(/SWG-2026/).fill('SWG-2026-00412');
  await page.getByPlaceholder(/SWG-2026/).blur();
  const saved = page.getByRole('button', { name: /^Save/ });
  if (await saved.count()) await saved.first().click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('pm_tracked_cases_v1')!)[0].userInwardNo)).toBe('SWG-2026-00412');
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export Backup (JSON)' }).click()]);
  expect(readFileSync(await backup.path(), 'utf8')).toContain('SWG-2026-00412');
  await page.getByRole('button', { name: 'Delete Case' }).click();
  await page.getByRole('button', { name: 'Confirm Delete' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pm_tracked_cases_v1')!).length)).toBe(0);

  await page.locator('#tab-directory').click();
  await page.getByRole('button', { name: 'Needs Verification', exact: true }).click();
  await expect(page.locator('#panel-boards')).toContainText('Verify Live');
  await page.getByRole('button', { name: /Flag Outdated/ }).first().click();
  await page.getByRole('button', { name: 'Save Flag Locally' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('pm_stale_reports_v1') ?? '[]').length)).toBe(1);
  const [gaps] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export Verification Gap List (CSV)' }).click()]);
  const csv = readFileSync(await gaps.path(), 'utf8');
  expect(csv).toContain('missing_sp_office');
  expect(csv).toContain('authority_needs_review');
});

test('printing the home page keeps its dark bands readable', async ({ page }) => {
  await start(page);
  await page.emulateMedia({ media: 'print' });
  const invisible = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main [class*="bg-[#"]')]
      .filter((el) => el.getClientRects().length && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' && /bg-\[#(111d14|18291c|243b28|3a5a40)\]( |$)/.test(el.className))
      .length
  );
  expect(invisible).toBe(0);
});

import { expect, goTab, start, test } from './helpers';

const TABS = ['home', 'router', 'draft', 'boards'] as const;

test('no horizontal overflow and, on phones, no control under 48px', async ({ page }, info) => {
  await start(page);
  for (const tab of TABS) {
    await goTab(page, tab);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), tab).toBeLessThanOrEqual(0);
    if (info.project.name !== 'mobile') continue;
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('button, select, textarea, summary, input:not([type=checkbox]):not([type=radio]):not([type=file]), a.inline-flex, a.flex, a[href^="tel:"], a[href^="mailto:"]')]
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ el, box }) => box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== 'hidden' && box.height < 47.5)
        .map(({ el, box }) => `${el.tagName} "${el.textContent?.trim().slice(0, 40)}" ${Math.round(box.height)}px`)
    );
    expect(small, tab).toEqual([]);
  }
});

for (const lang of ['en', 'gu', 'hi'] as const) {
  test(`all four tabs render in ${lang} with no missing keys`, async ({ page }) => {
    await start(page, lang);
    for (const tab of TABS) {
      await goTab(page, tab);
      await page.waitForLoadState('networkidle');
      const text = await page.locator('body').innerText();
      expect(text, tab).not.toMatch(/\bundefined\b|\[object|\{\{|�|\bNaN\b/);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      if (lang !== 'en') expect(await page.locator('main h1, main h2').first().innerText(), tab).toMatch(lang === 'gu' ? /[઀-૿]/ : /[ऀ-ॿ]/);
    }
  });
}

test('the hero falls back to the static terrain when motion is reduced, and 3D can be chosen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page);
  await expect(page.getByTestId('hero-static-svg')).toBeVisible();
  await expect(page.getByTestId('hero-3d-canvas')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: /3D Terrain/ }).click();
  const canvas = page.getByTestId('hero-3d-canvas');
  await expect(canvas).toBeVisible();
  const frame = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const first = await frame();
  await expect.poll(frame, { timeout: 5000 }).not.toBe(first);
});

test('only the scripts in use are requested, and the rest on demand', async ({ page }) => {
  await start(page, 'en');
  const sheets = () => page.locator('link[data-font]').evaluateAll((links) => links.map((l) => l.getAttribute('data-font')).sort());
  expect(await sheets()).toEqual(['latin']);
  await page.locator('button[lang="hi"]:visible').click();
  await expect.poll(sheets).toEqual(['hi', 'latin']);
  await page.locator('button[lang="gu"]:visible').click();
  await expect.poll(sheets).toEqual(['gu', 'hi', 'latin']);
});

test('the flag pop-up takes focus, keeps it, and gives it back', async ({ page }) => {
  await start(page, 'en');
  await goTab(page, 'boards');
  await page.locator('#tab-directory').click();
  const opener = page.getByRole('button', { name: /Flag Outdated/ }).first();
  await opener.click();
  await expect(page.locator('#stale-issue-type')).toBeFocused();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]')))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
});

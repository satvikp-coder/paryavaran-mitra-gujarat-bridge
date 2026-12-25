import { expect, goTab, start, test } from './helpers';
import type { Page } from '@playwright/test';

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Buttons and links that sit on top of each other, or whose own text is cut off. */
const clipped = (page: Page) =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('header button, header a[href], main button, main a[href], main input, main select')]
      .filter((e) => e.getClientRects().length);
    const name = (e: HTMLElement) => (e.id || e.textContent || e.tagName).trim().slice(0, 30);
    const scrolls = (e: HTMLElement | null): boolean => !!e && e !== document.body && (/(auto|scroll)/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement));
    const offScreen = all.filter((e) => !scrolls(e.parentElement) && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1))
      .map((e) => 'off screen: ' + name(e));
    // Faded background numerals are decoration and may run past a card's edge.
    const bad = all.filter((e) => [...e.querySelectorAll('*')].some((c) => !c.closest('[aria-hidden="true"]') && c.getClientRects().length && c.getBoundingClientRect().right > e.getBoundingClientRect().right + 1))
      .map((e) => 'cut: ' + name(e));
    bad.push(...offScreen);
    for (let i = 0; i < all.length; i++) {
      // The sticky header passes over the page by design.
      const a = all[i].getBoundingClientRect();
      for (let j = i + 1; j < all.length; j++) {
        if (all[i].contains(all[j]) || all[j].contains(all[i]) || !!all[i].closest('header') !== !!all[j].closest('header')) continue;
        const b = all[j].getBoundingClientRect();
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) {
          bad.push('overlap: ' + name(all[i]) + ' / ' + name(all[j]));
        }
      }
    }
    return bad.slice(0, 8);
  });

test.describe('before and without the script', () => {
  test.use({ expectedErrors: [/Failed to load resource/] });
  for (const [lang, script] of [['en', /[A-Za-z]{4}/], ['gu', /[\u0A80-\u0AFF]/], ['hi', /[\u0900-\u097F]/]] as const) {
    test(`the home screen is readable in ${lang} before the app arrives`, async ({ page }) => {
      await page.route(/\/assets\/.*\.js$/, (r) => r.abort());
      await page.addInitScript((l) => localStorage.setItem('pm_language_v1', l), lang);
      await page.goto('/');
      await expect(page.locator('#hero-headline')).toBeVisible();
      await expect(page.locator('#hero-headline')).toHaveText(script);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('a[href="tel:112"]').first()).toBeAttached();
    });
  }
});

test('the headline keeps its place and its element when the app takes over', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, o) => {
      const h = document.querySelector('#hero-headline');
      if (h) { (window as any).__h1 = h; o.disconnect(); }
    }).observe(document, { childList: true, subtree: true });
  });
  await start(page);
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => (window as any).__h1 === document.querySelector('#hero-headline'))).toBe(true);
});

test('Back and Forward step through tabs, and an unknown address shows the home screen', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await goTab(page, 'boards');
  await page.goBack();
  await expect(page.locator('#router-district-select')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#hero-headline')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#router-district-select')).toBeVisible();
  await page.reload();
  await expect(page.locator('#router-district-select')).toBeVisible();
  await page.goto('/nonexistent-route');
  await expect(page.locator('#hero-headline')).toBeVisible();
});

test('damaged saved settings and cases never blank the app', async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ['pm_language_v1', 'pm_hero_mode_override_v1']) localStorage.setItem(key, '{"bad":');
    localStorage.setItem('pm_tracked_cases_v1', '[null,5,{"id":1}]');
    localStorage.setItem('pm_stale_reports_v1', '[null,"x"]');
  });
  await page.goto('/');
  await expect(page.locator('#hero-headline')).toBeVisible();
  for (const tab of ['router', 'draft', 'boards'] as const) await goTab(page, tab);
  await page.locator('#tab-tracker').click();
  await expect(page.locator('#panel-boards')).toBeVisible();
});

test('all four tabs work when the browser refuses storage, and saving says so', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await page.goto('/');
  await page.locator('button[lang="gu"]:visible').click();
  await page.locator('button[lang="en"]:visible').click();
  await goTab(page, 'router');
  await goTab(page, 'draft');
  await page.locator('main textarea').first().fill('Black smoke from a chimney near the school every evening.');
  await page.getByRole('button', { name: 'Save to My Tracker' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'would not save' })).toBeVisible();
  await goTab(page, 'boards');
  await page.getByRole('button', { name: /Flag Outdated/ }).first().click();
  await page.getByRole('button', { name: 'Save Flag Locally' }).click();
  await expect(page.getByRole('dialog')).toContainText('Not saved');
});

test('a description of only spaces or invisible characters stays blocked, and a huge one works', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  const box = page.locator('main textarea').first();
  const copy = page.getByRole('button', { name: 'Copy Letter' });
  for (const empty of ['   \n\t ', '\u200b\u200c\u200d', '.... !!']) {
    await box.fill(empty);
    await expect(copy).toBeDisabled();
  }
  await box.fill('ગંદું પાણી पानी "quotes" \\back\\ 🌊 '.repeat(300));
  await expect(copy).toBeEnabled();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('a long letter is copied when emailing, behind a short link', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await page.locator('main textarea').first().fill('ગામના તળાવમાં ગંદું પાણી છોડાય છે. '.repeat(60));
  const mail = page.locator('main a[href^="mailto:ro-"], main a[href^="mailto:"]').first();
  expect((await mail.getAttribute('href'))!.length).toBeLessThanOrEqual(1900);
  await expect(page.locator('main')).toContainText('too long for an email link');
  await mail.click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('ગામના તળાવમાં');
});

test.describe('with a slow district download', () => {
  test.use({ serviceWorkers: 'block' });
  test('a late answer for one district never overwrites the next choice', async ({ page }) => {
    await page.route(/districts\/gj-(surat|rajkot)\.json/, async (route) => {
      await new Promise((r) => setTimeout(r, route.request().url().includes('surat') ? 3000 : 1500));
      await route.continue();
    });
    await start(page);
    await goTab(page, 'router');
    const pick = page.locator('#router-district-select');
    for (const id of ['gj-surat', 'gj-rajkot', 'gj-panchmahal']) await pick.selectOption(id);
    await page.waitForTimeout(3800);
    await expect(pick).toHaveValue('gj-panchmahal');
    await expect(page.locator('main')).toContainText('Godhra');
    await expect(page.locator('main')).not.toContainText(/(Surat|Rajkot) (District|Collector)/);
  });
});

test.describe('with Google Fonts blocked', () => {
  test.use({ expectedErrors: [/Failed to load resource/] });
  test('everything still works in fallback type', async ({ page }) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await start(page, 'gu');
    for (const tab of ['router', 'draft', 'boards', 'home'] as const) await goTab(page, tab);
    await expect(page.locator('#hero-headline')).toBeVisible();
  });
});

test('switching 3D and tabs repeatedly leaves at most one animation loop', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const live = new Set<number>();
    (window as any).__live = live;
    const raf = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => {
      const id = raf((t) => { live.delete(id); fn(t); });
      live.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => { live.delete(id); cancel(id); };
  });
  await start(page);
  const three = page.getByRole('button', { name: /3D Terrain/ });
  for (let i = 0; i < 15; i++) {
    await three.click();
    await page.getByRole('button', { name: /Lite Static/ }).click();
  }
  await three.click();
  for (let i = 0; i < 20; i++) await goTab(page, i % 2 ? 'home' : 'router');
  await expect(page.getByTestId('hero-3d-canvas')).toHaveCount(1);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as any).__live.size)).toBeLessThanOrEqual(1);
  await goTab(page, 'router');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as any).__live.size)).toBe(0);
});

test('failures are never cached, old caches go, and a damaged entry recovers', async ({ page, errors }) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const cachedMissing = await page.evaluate(async () => {
    await fetch('/data/districts/gj-nowhere.json').catch(() => {});
    return Boolean(await caches.match('/data/districts/gj-nowhere.json'));
  });
  expect(cachedMissing).toBe(false);
  // The real host answers 404 for the file requested on purpose above, and the browser logs it.
  await page.waitForTimeout(500);
  for (let i = errors.length - 1; i >= 0; i--) if (errors[i].includes('gj-nowhere.json')) errors.splice(i, 1);
  await page.evaluate(async () => {
    const name = (await caches.keys()).find((n) => n.startsWith('pm-shell-'))!;
    const cache = await caches.open(name);
    const key = (await cache.keys()).find((r) => r.url.includes('meta.json'))!;
    await cache.put(key, new Response('{"broken', { headers: { 'content-type': 'application/json' } }));
  });
  await page.reload();
  await goTab(page, 'router');
  await expect(page.locator('main')).toContainText('GPCB Regional');
});

test('every phone link is dialable and every field is large enough not to zoom', async ({ page, viewport }) => {
  await start(page);
  for (const tab of ['home', 'router', 'draft', 'boards'] as const) {
    await goTab(page, tab);
    await page.waitForLoadState('networkidle');
    for (const href of await page.locator('a[href^="tel:"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!))) {
      expect(href, tab).toMatch(/^tel:\+?\d{3,13}$/);
    }
    if (viewport!.width < 768) {
      const small = await page.locator('input:not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea').evaluateAll((els) =>
        els.filter((e) => e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.id || e.tagName));
      expect(small, tab).toEqual([]);
    }
  }
});

for (const [width, height, zoom] of [[320, 568, 1], [360, 800, 1], [390, 844, 1], [412, 915, 1], [800, 360, 1], [360, 800, 2]]) {
  test(`no sideways scroll at ${width}x${height}${zoom > 1 ? ' with 200% text' : ''}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'phone sizes');
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    for (const lang of ['en', 'gu', 'hi'] as const) {
      await page.addInitScript(([l, z]) => {
        localStorage.setItem('pm_language_v1', l as string);
        if (z === 2) addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '200%'));
      }, [lang, zoom]);
      await page.goto('/');
      for (const tab of ['home', 'router', 'draft', 'boards'] as const) {
        if (tab !== 'home') await goTab(page, tab);
        await page.waitForLoadState('networkidle');
        // A phone widens its layout to fit oversized content, which hides it from a scroll-width check.
        expect.soft(await page.evaluate(() => innerWidth), `${lang} ${tab}`).toBe(width);
        expect.soft(await overflow(page), `${lang} ${tab}`).toBeLessThanOrEqual(0);
        expect.soft(await clipped(page), `${lang} ${tab}`).toEqual([]);
      }
    }
  });
}

test('fields stay reachable with the phone keyboard open', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await start(page);
  await page.goto('/#router');
  await page.locator('#router-district-select').selectOption('gj-panchmahal');
  await page.locator('#router-taluka-select').selectOption('ghoghamba');
  const check = async (selector: string) => {
    const field = page.locator(selector).first();
    await field.focus();
    // Retried, because district data arriving above the field can move it once.
    await expect(async () => {
      await field.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const covering = await field.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (r.top < 0 || r.bottom > innerHeight) return `outside the screen: ${Math.round(r.top)}-${Math.round(r.bottom)}`;
        return hit === e || e.contains(hit) ? '' : `covered by ${hit?.tagName} ${hit?.className}`;
      });
      expect(covering, selector).toBe('');
    }).toPass({ timeout: 10_000 });
  };
  await check('#router-village-input');
  await page.getByRole('button', { name: /PIN/ }).first().click();
  await check('#router-pin-input');
  await page.goto('/#draft');
  await check('main textarea');
});

test('tick boxes and pop-up buttons keep their size', async ({ page }) => {
  await start(page);
  const narrow = () => page.locator('main input[type=checkbox]').evaluateAll((all) =>
    all.filter((e) => e.getClientRects().length && e.getBoundingClientRect().width < 15).length);
  await goTab(page, 'router');
  await expect(page.locator('main')).toContainText('GPCB Regional');
  expect(await narrow()).toBe(0);
  await goTab(page, 'draft');
  expect(await page.locator('main input[type=checkbox]').count()).toBeGreaterThan(0);
  expect(await narrow()).toBe(0);
  await goTab(page, 'boards');
  await page.getByRole('button', { name: /Flag Outdated/ }).first().click();
  const widths = await page.locator('[role=dialog] button').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().width));
  expect(Math.min(...widths)).toBeGreaterThanOrEqual(48);
});

test('an edit the phone refuses to store is reported, not shown as saved', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await page.locator('main textarea').first().fill('Black smoke from a chimney near the school every evening.');
  await page.getByRole('button', { name: 'Save to My Tracker' }).click();
  await goTab(page, 'boards');
  await page.locator('#tab-tracker').click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await page.getByPlaceholder(/SWG-2026/).fill('SWG-2026-00412');
  await page.getByRole('button', { name: /^Save/ }).click();
  await expect(page.locator('#panel-boards')).toContainText('Not saved');
  await expect(page.getByPlaceholder(/SWG-2026/)).toHaveValue('SWG-2026-00412');
});

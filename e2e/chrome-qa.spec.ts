import { expect, goTab, start, test } from './helpers';
import type { Page } from '@playwright/test';

const description = (page: Page) => page.locator('main textarea').first();
const TYPED = 'Black smoke from a chimney near the school every evening.';

test('typed text survives tab switches, Back and reload; only Clear empties it', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await description(page).fill(TYPED);
  await goTab(page, 'boards');
  await goTab(page, 'draft');
  await expect(description(page)).toHaveValue(TYPED);
  await goTab(page, 'router');
  await page.goBack();
  await expect(description(page)).toHaveValue(TYPED);
  await page.reload();
  await expect(description(page)).toHaveValue(TYPED);
  await page.getByRole('button', { name: 'Clear form' }).click();
  await expect(description(page)).toHaveValue(TYPED);
  await page.getByRole('button', { name: 'Tap again to clear what you typed' }).click();
  await expect(description(page)).toHaveValue('');
});

test('the Draft tab opens on the place chosen in the router, and keeps the typed text', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await description(page).fill(TYPED);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-kutch');
  await page.locator('#router-taluka-select').selectOption('bhuj');
  await goTab(page, 'draft');
  await expect(page.locator('#studio-district')).toHaveValue('gj-kutch');
  await expect(page.locator('#studio-taluka')).toHaveValue('bhuj');
  await expect(page.locator('#studio-authority')).toHaveValue('kut-gpcb-ro-west');
  await expect(description(page)).toHaveValue(TYPED);
  await page.locator('#studio-district').selectOption('gj-surat');
  await goTab(page, 'router');
  await expect(page.locator('#router-district-select')).toHaveValue('gj-surat');
});

for (const [district, oneOffice] of [['gj-kutch', 'bhuj'], ['gj-bharuch', 'ankleshwar'], ['gj-valsad', 'umbergaon']]) {
  test(`${district}: two offices are explained, and a mapped taluka resolves to one`, async ({ page }) => {
    await start(page);
    await goTab(page, 'router');
    await page.locator('#router-district-select').selectOption(district);
    const note = page.getByRole('note').filter({ hasText: 'Two Pollution Board regional offices' });
    await expect(note.first()).toBeVisible();
    await page.locator('#router-taluka-select').selectOption(oneOffice);
    await expect(note).toHaveCount(0);
  });
}

test('an invalid PIN removes the previous offices', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.getByRole('button', { name: /PIN Lookup/ }).click();
  await page.locator('#router-pin-input').fill('382445');
  await expect(page.locator('#router-step3-heading')).toBeVisible();
  await page.locator('#router-pin-input').fill('999999');
  await expect(page.locator('#router-step3-heading')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Draft Legal Letter');
  await page.locator('#router-pin-input').fill('382445');
  await expect(page.locator('#router-step3-heading')).toBeVisible();
});

test('every village can be reached by scrolling, with the count shown', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-panchmahal');
  await page.locator('#router-taluka-select').selectOption('ghoghamba');
  await page.locator('#router-village-input').click();

  const list = page.locator('#router-village-input-list');
  const total = await list.locator('[role=option]').count();
  expect(total).toBeGreaterThan(40);
  await expect(list).toContainText(`Showing ${total} villages`);
  const ranjit = list.locator('[role=option]').filter({ hasText: 'Ranjitnagar' });
  await ranjit.scrollIntoViewIfNeeded();
  await expect(ranjit).toBeVisible();

});

test('no internal wording or office codes reach the screen', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-ahmedabad');
  await expect(page.locator('main')).toContainText('unconfirmed');
  await expect(page.locator('main')).not.toContainText(/Blueprint|needs_review/);
  await goTab(page, 'boards');
  await expect(page.locator('#panel-boards')).toContainText('Pollution Board regional office');
  await expect(page.locator('main')).not.toContainText(/Blueprint|needs_review|(?<![\w-])(gpcb-ro|gpcb-ho|noise-police|sp-police)(?![\w@-])/);
});

test('a full stop added to the example does not unlock sending', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await page.getByRole('button', { name: /Example/ }).first().click();
  await description(page).press('End');
  await description(page).pressSequentially('.');
  await expect(page.locator('main a[href^="mailto:"][href*="subject="]')).toHaveCount(0);
});

test('the desktop emergency buttons each dial the number they show', async ({ page, viewport }) => {
  test.skip(viewport!.width < 1024, 'desktop header');
  await start(page);
  for (const number of ['112', '1926']) {
    await expect(page.locator(`header a[href="tel:${number}"]`)).toHaveText(number);
  }
});

test('helpline numbers stay on one line and titles are not cut', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'sizes set here');
  await start(page, 'gu');
  for (const width of [360, 640, 800, 900, 960]) {
    await page.setViewportSize({ width, height: 400 });
    const bad = await page.locator('a[href^="tel:"]').filter({ has: page.locator('p') }).evaluateAll((links) =>
      links.flatMap((a) => {
        const p = a.querySelector('p')!;
        const label = a.querySelector('span')!;
        const lines = p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight);
        return lines > 1.5 || label.scrollWidth > label.clientWidth + 1 ? [`${p.textContent} ${lines}`] : [];
      }));
    expect(bad, `${width}px`).toEqual([]);
  }
});

test('no middle dot is left at the end of a line, and board numbers do not split', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phone sizes');
  await start(page);
  for (const width of [320, 360, 390, 412]) {
    await page.setViewportSize({ width, height: 800 });
    for (const tab of ['home', 'router', 'draft', 'boards'] as const) {
      await goTab(page, tab);
      const dangling = await page.evaluate(() => {
        const out: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const top = (node: Node, i: number) => {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          return range.getClientRects()[0]?.top;
        };
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.textContent!;
          if (node.parentElement!.closest('option, script, template, .print-only')) continue;
          for (let i = text.indexOf('·'); i >= 0; i = text.indexOf('·', i + 1)) {
            const next = text.slice(i + 1).search(/\S/);
            const dot = top(node, i);
            if (dot === undefined) continue;
            // What follows the dot may sit in the next text node of the same line of markup.
            let after = node as Node;
            let at = next < 0 ? -1 : i + 1 + next;
            if (at < 0) {
              const rest = document.createTreeWalker(node.parentElement!, NodeFilter.SHOW_TEXT);
              rest.currentNode = node;
              for (let n = rest.nextNode(); n && at < 0; n = rest.nextNode()) {
                const j = n.textContent!.search(/\S/);
                if (j >= 0) [after, at] = [n, j];
              }
            }
            if (at < 0 || Math.abs(top(after, at)! - dot) > 4) {
              out.push(`${node.parentElement!.tagName} ${node.parentElement!.textContent!.slice(0, 60)}`);
            }
          }
        }
        return out;
      });
      expect(dangling, `${width} ${tab}`).toEqual([]);
    }
    const split = await page.locator('main span.font-editorial').filter({ hasText: /^0[1-4]$/ }).evaluateAll((all) =>
      all.filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 1.8).length);
    expect(split, `${width} numerals`).toBe(0);
  }
});

test('opening a saved case starts its own letter, after asking', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await description(page).fill(TYPED);
  await page.getByRole('button', { name: 'Save to My Tracker' }).click();
  await description(page).fill('A different complaint about the village pond.');
  await goTab(page, 'boards');
  await page.locator('#tab-tracker').click();
  await page.getByRole('button', { name: /Draft Studio/ }).first().click();
  await expect(page.locator('#panel-boards')).toContainText('replaces the letter you are writing');
  await page.getByRole('button', { name: /replaces the letter/ }).click();
  await expect(description(page)).toHaveValue('');
});

test('Clear forgets the office chosen in the router', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-kutch');
  await goTab(page, 'draft');
  await page.locator('#studio-authority').selectOption('kut-gpcb-ro-east');
  await page.getByRole('button', { name: 'Clear form' }).click();
  await page.getByRole('button', { name: 'Tap again to clear what you typed' }).click();
  await goTab(page, 'boards');
  await goTab(page, 'draft');
  await expect(page.locator('#studio-authority')).toHaveValue('');
});

test('Ahmedabad is not described as having two offices', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.locator('#router-district-select').selectOption('gj-ahmedabad');
  await expect(page.getByRole('note').filter({ hasText: 'Several Pollution Board' }).first()).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Two Pollution Board');
});

test('an anonymous draft keeps no name or number in storage', async ({ page }) => {
  await start(page);
  await goTab(page, 'draft');
  await page.locator('#studio-name').fill('Ramesh Patel');
  await page.locator('#studio-contact').fill('9000000000');
  await page.getByLabel(/anonym/i).first().check();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('pm_draft_v1'))).not.toMatch(/Ramesh|9000000000/);
});

test('evidence ticks survive a language change without duplicating', async ({ page }) => {
  await start(page, 'gu');
  await goTab(page, 'draft');
  const ticked = page.locator('main input[type=checkbox]:checked');
  await expect(ticked).toHaveCount(2);
  await page.locator('header button[lang=en]:visible').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(ticked).toHaveCount(2);
  await ticked.first().uncheck();
  await expect(ticked).toHaveCount(1);
});

test('correcting a rejected PIN does not bring old offices back', async ({ page }) => {
  await start(page);
  await goTab(page, 'router');
  await page.getByRole('button', { name: /PIN Lookup/ }).click();
  await page.locator('#router-pin-input').fill('999999');
  await page.locator('#router-pin-input').press('Backspace');
  await expect(page.locator('#router-step3-heading')).toHaveCount(0);
});

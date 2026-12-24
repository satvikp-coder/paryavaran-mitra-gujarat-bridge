import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails on any console error or uncaught page error. */
export const test = base.extend<{ errors: string[]; expectedErrors: RegExp[] }>({
  // Network failures a test provokes on purpose.
  expectedErrors: [[], { option: true }],
  errors: [
    async ({ page, expectedErrors }, use) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
      page.on('pageerror', (e) => errors.push(e.message));
      await use(errors);
      expect(errors.filter((e) => !expectedErrors.some((ok) => ok.test(e)))).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function start(page: Page, language: 'en' | 'gu' | 'hi' = 'en') {
  await page.addInitScript((lang) => {
    if (!sessionStorage.getItem('e2e')) {
      localStorage.setItem('pm_language_v1', lang);
      sessionStorage.setItem('e2e', '1');
    }
  }, language);
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
}

const TABS = ['home', 'router', 'draft', 'boards'] as const;
export type Tab = (typeof TABS)[number];

/** The header navigation on desktop and the floating dock on phones, in the same order. */
export async function goTab(page: Page, tab: Tab) {
  const mobile = (page.viewportSize()?.width ?? 0) < 768;
  const nav = mobile ? page.locator('nav').last() : page.locator('header nav').first();
  await nav.locator('button').nth(TABS.indexOf(tab)).click();
  await expect(page.locator('main')).toBeVisible();
}

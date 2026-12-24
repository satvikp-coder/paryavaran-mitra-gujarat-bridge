import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from './translations';

test('all three supported languages share exact translation key parity with non-empty values', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  for (const lang of ['gu', 'hi'] as const) {
    const langKeys = Object.keys(TRANSLATIONS[lang]).sort();
    assert.deepEqual(langKeys, enKeys, `Key mismatch in ${lang}`);
  }

  for (const lang of ['en', 'gu', 'hi'] as const) {
    for (const [key, value] of Object.entries(TRANSLATIONS[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key} must be string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} must not be empty`);
    }
  }
});

test('language switcher options include Gujarati, English, and Hindi', () => {
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => o.code),
    ['gu', 'en', 'hi']
  );
  assert.equal(TRANSLATIONS.en.epigraphGujarati, 'વણ જોઈતું ન સંગ્રહીએ');
  assert.equal(TRANSLATIONS.gu.epigraphGujarati, 'વણ જોઈતું ન સંગ્રહીએ');
});

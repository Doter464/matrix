import { test } from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/en.js';
import ru from '../src/i18n/ru.js';
import { interviews } from '../src/data/evidence.js';
import { translate, setLang, t, tp, formatSom, formatQty, formatPct, formatDate, initLang } from '../src/i18n/index.js';

/** Intl uses no-break and narrow no-break spaces; compare with plain ones. */
const plain = (text) => text.replace(/[  ]/g, ' ');

test('English and Russian dictionaries have exactly the same keys', () => {
  const onlyEn = Object.keys(en).filter((key) => !(key in ru));
  const onlyRu = Object.keys(ru).filter((key) => !(key in en));
  assert.deepEqual({ onlyEn, onlyRu }, { onlyEn: [], onlyRu: [] });
});

test('no dictionary entry is empty', () => {
  for (const [lang, dict] of Object.entries({ en, ru })) {
    for (const [key, value] of Object.entries(dict)) assert.ok(value.trim().length > 0, `${lang}: ${key}`);
  }
});

test('translate fills every placeholder and keeps unknown ones', () => {
  assert.equal(translate({ greet: 'Hi {name}, {name}! {other}' }, 'greet', { name: 'Aida' }), 'Hi Aida, Aida! {other}');
});

test('a missing key falls back to the key itself', () => {
  setLang('en');
  assert.equal(t('missing.key'), 'missing.key');
});

test('formatSom shows whole som with local grouping', () => {
  setLang('en');
  assert.equal(plain(formatSom(165000)), '1,650 som');
  setLang('ru');
  assert.equal(plain(formatSom(165000)), '1 650 сом');
});

test('formatQty picks litres and the local decimal mark', () => {
  setLang('en');
  assert.equal(plain(formatQty(1500, 'ml')), '1.5 L');
  assert.equal(plain(formatQty(12, 'pcs')), '12 pcs');
  setLang('ru');
  assert.equal(plain(formatQty(1500, 'ml')), '1,5 л');
  assert.equal(plain(formatQty(800, 'g')), '800 г');
});

test('formatPct rounds to whole percent', () => {
  setLang('en');
  assert.equal(plain(formatPct(0.0612)), '6%');
});

test('formatDate writes a short, long or full date in the page language', () => {
  setLang('en');
  assert.deepEqual(['short', 'long', 'full'].map((style) => plain(formatDate('2026-12-15', style))), ['Dec 15', 'Tuesday, December 15', 'December 15, 2026']);
  setLang('ru');
  assert.equal(plain(formatDate('2026-12-15', 'full')), '15 декабря 2026 г.');
  setLang('en');
});

test('Russian copy joins thousands with a no-break space, so a number never splits across lines', () => {
  assert.deepEqual(Object.keys(ru).filter((key) => /\d \d/.test(ru[key])), []);
});

test('a formatted amount never breaks from its unit', () => {
  setLang('en');
  assert.deepEqual([formatQty(600, 'g'), formatQty(12000, 'ml'), formatSom(90000)], ['600 g', '12 L', '900 som']);
  setLang('ru');
  assert.deepEqual([formatQty(12000, 'ml'), formatSom(90000)], ['12 л', '900 сом']);
  setLang('en');
});

test('copy keeps a number or a placeholder together with the unit after it', () => {
  const unitAfterNumber = /(\d|\})[ ](km|kg|ml|som|км|кг|мл|сом|г|л|L|g)(?![\p{L}])/u;
  const offenders = (dict) => Object.keys(dict).filter((key) => unitAfterNumber.test(dict[key]));
  assert.deepEqual({ en: offenders(en), ru: offenders(ru) }, { en: [], ru: [] });
});

test('copy uses a hyphen, never a long dash, and the hyphen never starts a line', () => {
  const texts = {
    ...Object.fromEntries(Object.entries(en).map(([key, value]) => [`en:${key}`, value])),
    ...Object.fromEntries(Object.entries(ru).map(([key, value]) => [`ru:${key}`, value])),
    ...Object.fromEntries(interviews.flatMap((interview, i) => [[`quote${i + 1}:en`, interview.quote.en], [`quote${i + 1}:ru`, interview.quote.ru]])),
  };
  const offenders = Object.keys(texts).filter((key) => /—| - /.test(texts[key]));
  assert.deepEqual(offenders, []);
});

test('a short Russian date has no abbreviation dot, so a sentence can end on it', () => {
  setLang('ru');
  assert.equal(plain(formatDate('2026-12-17')), '17 декабря');
  setLang('en');
});

test('tp picks the right Russian and English plural', () => {
  setLang('ru');
  assert.deepEqual([1, 2, 5, 21].map((n) => tp('plural.days', n)), ['1 день', '2 дня', '5 дней', '21 день']);
  setLang('en');
  assert.deepEqual([1, 2].map((n) => tp('plural.days', n)), ['1 day', '2 days']);
});

test('initLang: the URL wins, then the saved choice, then English', () => {
  const saved = (value) => ({ getItem: () => value, setItem: () => {} });
  assert.equal(initLang('?lang=ru', saved('en')), 'ru');
  assert.equal(initLang('', saved('ru')), 'ru');
  assert.equal(initLang('?lang=de', saved(null)), 'en');
  assert.equal(initLang('', null), 'en');
  assert.equal(initLang('', { getItem: () => { throw new Error('blocked'); }, setItem: () => {} }), 'en');
  setLang('en');
});

test('the forecast accuracy note names the backtest the app runs: 76 days to fit, the last 14 to score', () => {
  // selectors.js keeps 90 days of history; backtest() holds out the last 14.
  for (const dictionary of [en, ru]) {
    const text = dictionary['forecast.accuracy.method'];
    assert.match(text, /\b76\b/);
    assert.match(text, /\b14\b/);
  }
});

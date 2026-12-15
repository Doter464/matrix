import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDemoState } from '../src/data/demo.js';
import { costOf } from '../src/core/money.js';
import { setLang, formatQty } from '../src/i18n/index.js';
import { heroStory, heroView } from '../src/ui/landing/hero-mosaic.js';
import { landingModel, pageView, headerView, footerView } from '../src/ui/landing/sections.js';
import { ROWS } from '../src/data/competitors.js';
import { interviews } from '../src/data/evidence.js';

const TODAY = '2026-12-14';

/** A dictionary key that reached the page instead of its text. */
const LEAKED_KEY = /(?<![\w/.-])(landing|compare|source|hero)\.[a-zA-Z]/;

/** @param {{ toString(): string }} markup */
const text = (markup) => String(markup);

test('the hero runs the real matching on the demo morning: milk goes to the café 1.2 km away', () => {
  const story = heroStory(createDemoState({ today: TODAY }), TODAY);
  assert.ok(story);
  assert.equal(story.offer.ingredientId, 'milk');
  assert.deepEqual(story.partners.map((p) => p.venueId), ['n1', 'n5', 'n3', 'n2']);
  assert.equal(story.chosen.venueId, 'n1');
  assert.equal(story.savedTyiyn, costOf(story.chosen.takeQty, 'ml', story.ingredient.price));
  assert.ok(story.savedTyiyn > 0);
  assert.equal(story.split.atRisk, 20000);
  assert.ok(story.path.length > 0);
});

test('before the offer, the hero glazes the venues that need the product and shows the surplus', () => {
  setLang('en');
  const story = heroStory(createDemoState({ today: TODAY }), TODAY);
  assert.ok(story);
  const idle = text(heroView(story, 'idle'));
  assert.equal((idle.match(/class="v-turquoise"/g) ?? []).length, story.partners.length * 4, 'each 2 x 2 venue that needs milk is turquoise');
  assert.match(idle, /class="chip chip--soon"/);
  assert.match(idle, new RegExp(`class="surplus-figure">${formatQty(story.split.surplus, 'ml')}<`));
  assert.match(idle, /Needs milk/);
});

test('the hero has no story when nothing will be left over', () => {
  const state = createDemoState({ today: TODAY });
  const noEventMilk = { ...state, batches: state.batches.filter((b) => b.id !== 'b-milk-event') };
  assert.equal(heroStory(noEventMilk, TODAY), null);
});

test('the whole page renders in English and Russian with no dictionary key left untranslated', () => {
  const model = landingModel(TODAY, { interviews: [] });
  for (const lang of ['en', 'ru']) {
    setLang(lang);
    for (const phase of ['idle', 'running', 'done']) {
      const markup = text(headerView()) + text(pageView(model, { phase })) + text(footerView());
      const leaked = markup.match(LEAKED_KEY);
      assert.equal(leaked, null, `${lang}/${phase}: ${leaked?.[0]}`);
    }
  }
  setLang('en');
});

test('the evidence section appears only when there are real interviews', () => {
  setLang('en');
  const without = text(pageView(landingModel(TODAY, { interviews: [] }), { phase: 'idle' }));
  assert.doesNotMatch(without, /id="evidence"/);
  const interview = {
    who: { en: 'Owner of a coffee shop', ru: 'Владелец кофейни' },
    where: { en: 'Dzhal', ru: 'мкр. Джал' },
    quote: { en: 'We pour out milk every week.', ru: 'Каждую неделю выливаем молоко.' },
  };
  const withOne = text(pageView(landingModel(TODAY, { interviews: [interview] }), { phase: 'idle' }));
  assert.match(withOne, /id="evidence"/);
  assert.match(withOne, /We pour out milk every week\./);
  const plain = (/** @type {string} */ markup) => markup.replace(/<(?!\/p>)[^>]+>/g, '');
  assert.match(plain(withOne), /Owner of a coffee shop, Dzhal<\/p>/, 'an interview without a date shows no date');
  assert.match(plain(withOne), /1 in-person interview in Bishkek/);
  setLang('ru');
  const inRussian = text(pageView(landingModel(TODAY, { interviews: [{ ...interview, date: '2026-12-15' }] }), { phase: 'idle' }));
  assert.match(inRussian, /Каждую неделю выливаем молоко\./);
  assert.match(plain(inRussian), /Владелец кофейни, мкр\. Джал · 15 декабря<\/p>/);
  setLang('en');
});

test('the evidence holds the five interviews, each with who, where and the quote in both languages', () => {
  assert.equal(interviews.length, 5);
  for (const interview of interviews) {
    for (const field of [interview.who, interview.where, interview.quote]) {
      assert.ok(field.en.trim() && field.ru.trim(), JSON.stringify(field));
    }
  }
});

test('the comparison table has a row per feature and never says a competitor lacks one', () => {
  setLang('en');
  const markup = text(pageView(landingModel(TODAY, { interviews: [] }), { phase: 'idle' }));
  const table = markup.slice(markup.indexOf('id="compare"'));
  assert.equal((table.match(/<tr data-row=/g) ?? []).length, ROWS.length);
  assert.match(table, /Not found in public materials/);
  assert.doesNotMatch(table, />No</);
});

test('the forecast error on the page is the one measured on the demo data', () => {
  setLang('en');
  const model = landingModel(TODAY, { interviews: [] });
  assert.ok(model.accuracy.wape < model.accuracy.baselineWape);
  const markup = text(pageView(model, { phase: 'idle' }));
  assert.match(markup, new RegExp(`${Math.round(model.accuracy.wape * 100)}%`));
  assert.match(markup, new RegExp(`${Math.round(model.accuracy.baselineWape * 100)}%`));
});

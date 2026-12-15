import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, raw } from '../src/ui/dom.js';
import { tileBars, scoreTiles, stateChip, logoMark } from '../src/ui/tiles.js';

/** @param {string} text @param {string} fragment */
const countOf = (text, fragment) => text.split(fragment).length - 1;

test('html escapes interpolated strings', () => {
  assert.equal(html`<p>${'<b>x</b>'}</p>`.value, '<p>&lt;b&gt;x&lt;/b&gt;</p>');
  assert.equal(html`<a title="${'"quoted" & \'single\''}"></a>`.value, '<a title="&quot;quoted&quot; &amp; &#39;single&#39;"></a>');
});

test('html does not escape nested templates or raw markup twice', () => {
  const inner = html`<b>${'&'}</b>`;
  assert.equal(html`<p>${inner}${raw('<i>ok</i>')}</p>`.value, '<p><b>&amp;</b><i>ok</i></p>');
});

test('html joins arrays and drops null, undefined and false', () => {
  const items = ['a', '<b>'].map((item) => html`<li>${item}</li>`);
  assert.equal(html`<ul>${items}</ul>${null}${undefined}${false}${0}`.value, '<ul><li>a</li><li>&lt;b&gt;</li></ul>0');
});

test('tileBars draws one tile per step, with forecast days as ghost tiles', () => {
  const out = tileBars({ actual: [10, 5], forecast: [8], maxTiles: 10, label: 'Sales' }).value;
  assert.equal(countOf(out, 'class="tile"'), 15);
  assert.equal(countOf(out, 'class="tile ghost"'), 8);
  assert.match(out, /role="img" aria-label="Sales"/);
});

test('tileBars keeps a small non-zero day visible', () => {
  const out = tileBars({ actual: [100, 1], forecast: [], maxTiles: 10, label: 'x' }).value;
  assert.equal(countOf(out, 'class="tile"'), 11);
});

test('scoreTiles fills a share of ten tiles', () => {
  const out = scoreTiles(0.76).value;
  assert.equal(countOf(out, 'class="tile on"'), 8);
  assert.equal(countOf(out, 'class="tile"'), 2);
});

test('stateChip and logoMark are built from tiles', () => {
  assert.match(stateChip('risk', '<At risk>').value, /class="chip chip--risk".*&lt;At risk&gt;/);
  assert.equal(countOf(logoMark().value, '<i'), 9);
});

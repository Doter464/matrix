// @ts-check
// The landing page as markup: header, the sections in the order the jury
// scores them, and the footer. Live figures come from one in-memory demo
// morning (`landingModel`); copy comes from the dictionaries.

import { html } from '../dom.js';
import { t, tp, getLang, formatNumber, formatPct, formatDate } from '../../i18n/index.js';
import { createDemoState } from '../../data/demo.js';
import { SOURCES } from '../../data/sources.js';
import { COMPETITORS, ROWS, CHECKED_ON } from '../../data/competitors.js';
import { REPO_URL } from '../../config.js';
import { menuAccuracy, dishForecast, jointPurchaseOffer } from '../../state/selectors.js';
import { tileBars, logoMark } from '../tiles.js';
import { dishName } from '../app/format.js';
import { heroStory, heroView } from './hero-mosaic.js';
import { networkSection, routeStrip } from './network-story.js';
import { themeSwitch } from '../theme.js';

/** @typedef {import('../../data/evidence.js').Interview} Interview */
/** @typedef {import('../theme.js').Theme} Theme */
/** @typedef {import('./hero-mosaic.js').HeroPhase} HeroPhase */
/** @typedef {ReturnType<typeof landingModel>} LandingModel */

/** The dish whose sales the AI section draws. */
const SHOWCASE_DISH = 'cappuccino';
/** The ingredient of the joint-order example. */
const JOINT_INGREDIENT = 'coffee';

/** Inputs of the loss estimate, from the sources in the Problem section. */
const ESTIMATE = Object.freeze({ turnoverSom: 36e9, foodShare: 0.3, lossLow: 0.04, lossHigh: 0.1 });

/** The estimate's range in billions of som, formatted: food spend × share lost. */
function estimateRange() {
  const { turnoverSom, foodShare, lossLow, lossHigh } = ESTIMATE;
  return {
    low: formatNumber((turnoverSom * foodShare * lossLow) / 1e9),
    high: formatNumber((turnoverSom * foodShare * lossHigh) / 1e9),
  };
}

/** Sourced figures, each drawn as a row of tiles: `solid` glazed, `range` outlined. */
const FACTS = [
  { key: 'waste', source: 'unep', tiles: { solid: 7, range: 0, total: 25, glaze: 'brick' } },
  { key: 'foodCost', source: 'toast', tiles: { solid: 6, range: 1, total: 20, glaze: 'ochre' } },
  { key: 'loss', source: 'nory', tiles: { solid: 2, range: 3, total: 50, glaze: 'brick' } },
  { key: 'turnover', source: 'natstat', tiles: null },
];

const CAUSES = ['expiry', 'shortages', 'ordering', 'nextDoor'];

/** Capabilities and the demo screen that shows each. The network leads. */
const CAPABILITIES = [
  { key: 'network', screen: 'network' },
  { key: 'expiry', screen: 'stock' },
  { key: 'shortages', screen: 'stock' },
  { key: 'forecast', screen: 'forecast' },
  { key: 'suppliers', screen: 'forecast' },
  { key: 'markdowns', screen: 'insights' },
  { key: 'anticrisis', screen: 'insights' },
  { key: 'voice', screen: 'today' },
];

const TRY_STEPS = [
  { key: 'offer', screen: 'today' },
  { key: 'sell', screen: 'pos' },
  { key: 'ask', screen: 'today' },
];

const ALGORITHMS = ['forecast', 'order', 'surplus', 'matching', 'shortages', 'markdowns', 'anticrisis', 'suppliers', 'commands'];
const ALGORITHM_COLUMNS = ['input', 'method', 'output', 'check'];

const NEXT_STEPS = ['interviews', 'pilot', 'network', 'sync'];

/** Where each row of the comparison can be seen in the Matrix demo. */
const MATRIX_SCREEN = {
  techcards: 'recipes',
  stock: 'stock',
  offline: 'pos',
  forecast: 'forecast',
  suppliers: 'forecast',
  surplusExchange: 'network',
  jointPurchase: 'forecast',
};

/**
 * Everything the page computes, from one demo morning held in memory. The
 * visitor's own demo in app.html is not touched.
 * @param {string} today
 * @param {{ interviews: Interview[] }} input
 */
export function landingModel(today, { interviews }) {
  const state = createDemoState({ today });
  const tiers = [...(state.priceTiers[JOINT_INGREDIENT] ?? [])].sort((a, b) => a.minQty - b.minQty);
  return {
    today,
    story: heroStory(state, today),
    accuracy: menuAccuracy(state, today),
    dish: dishForecast(state, SHOWCASE_DISH, today),
    joint: { ...jointPurchaseOffer(state, JOINT_INGREDIENT, today), tiers, venues: state.neighbors },
    interviews,
  };
}

/** @param {string} id */
function source(id) {
  const found = SOURCES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown source: ${id}`);
  return found;
}

/** @param {string} id */
const sourceLink = (id) => {
  const { url, labelKey } = source(id);
  return html`<a class="source-link" href="${url}" target="_blank" rel="noopener">${t(labelKey)}</a>`;
};

/** @param {string} screen */
const demoHref = (screen) => `app.html${getLang() === 'en' ? '' : `?lang=${getLang()}`}#/${screen}`;

/** @param {{ solid: number, range: number, total: number, glaze: string }} tiles */
function shareTiles({ solid, range, total, glaze }) {
  return html`<span class="share-tiles share-tiles--${glaze}" aria-hidden="true">${Array.from({ length: total }, (_, i) => {
    if (i < solid) return html`<i class="on"></i>`;
    if (i < solid + range) return html`<i class="range"></i>`;
    return html`<i></i>`;
  })}</span>`;
}

/** The language switch, shared by header and footer. */
const langSwitch = () => html`<button class="btn btn--outline btn--small lang-tile" type="button" data-action="switch-lang"
  lang="${getLang() === 'en' ? 'ru' : 'en'}" aria-label="${t('app.langSwitchLabel')}">${t('app.langOther')}</button>`;

/** @param {Theme} [theme] */
export function headerView(theme = 'light') {
  const links = [['problem', 'landing.nav.problem'], ['network', 'landing.nav.network'], ['ai', 'landing.nav.ai'], ['compare', 'landing.nav.compare']];
  return html`
    <div class="site-header-inner">
      <a class="logo" href="#top" aria-label="${t('landing.home')}">${logoMark()}<span>Matrix</span></a>
      <nav class="site-nav" aria-label="${t('landing.nav.label')}">
        <ul>${links.map(([id, key]) => html`<li><a href="#${id}">${t(key)}</a></li>`)}</ul>
      </nav>
      <div class="header-tools">${themeSwitch(theme)}${langSwitch()}</div>
    </div>`;
}

/** @param {LandingModel} model @param {HeroPhase} phase */
function heroSection(model, phase) {
  const facts = [['venues', 'twogis'], ['waste', 'unep']];
  return html`
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero-copy">
        <h1 id="hero-title">${t('landing.hero.title')}</h1>
        <p class="hero-lead">${t('landing.hero.lead')}</p>
        <div class="hero-actions">
          <a class="btn btn--primary btn--hero" href="${demoHref('today')}">${t('landing.cta.demo')}</a>
          <a class="btn btn--outline btn--hero" href="#network">${t('landing.cta.how')}</a>
        </div>
        <dl class="hero-facts">${facts.map(([key, id]) => html`
          <div>
            <dt>${t(`landing.hero.fact.${key}.figure`)}</dt>
            <dd>${t(`landing.hero.fact.${key}.text`)} ${sourceLink(id)}</dd>
          </div>`)}</dl>
      </div>
      <div class="hero-stage" id="hero-stage">${model.story ? heroView(model.story, phase) : ''}</div>
    </section>`;
}

function problemSection() {
  const { turnoverSom, foodShare, lossLow, lossHigh } = ESTIMATE;
  return html`
    <section class="section" id="problem" aria-labelledby="problem-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="problem-title">${t('landing.problem.title')}</h2>
          <p>${t('landing.problem.lead')}</p>
        </header>
        <div class="problem-grid">
          <dl class="window facts">${FACTS.map((fact) => html`
            <div class="fact">
              <dt>${t(`landing.problem.fact.${fact.key}.figure`)}</dt>
              <dd>
                ${fact.tiles ? shareTiles(fact.tiles) : ''}
                <span class="fact-text">${t(`landing.problem.fact.${fact.key}.text`)}</span>
                ${sourceLink(fact.source)}
              </dd>
            </div>`)}</dl>
          <div class="window estimate">
            <h3>${t('landing.problem.estimate.title')}</h3>
            <p class="estimate-value">${t('landing.problem.estimate.value', estimateRange())}</p>
            <p class="estimate-formula">${t('landing.problem.estimate.formula', {
              turnover: formatNumber(turnoverSom / 1e9, 0),
              share: formatPct(foodShare),
              low: formatPct(lossLow),
              high: formatPct(lossHigh),
            })}</p>
            <p class="note">${t('landing.problem.estimate.note')}</p>
          </div>
        </div>
        <h3 class="subhead">${t('landing.problem.causes')}</h3>
        <ul class="causes-list">${CAUSES.map((key) => html`
          <li>
            <h4>${t(`landing.problem.cause.${key}.title`)}</h4>
            <p>${t(`landing.problem.cause.${key}.body`)}</p>
          </li>`)}</ul>
      </div>
    </section>`;
}

/** @param {Interview[]} interviews */
function evidenceSection(interviews) {
  if (interviews.length === 0) return '';
  const lang = getLang();
  return html`
    <section class="section" id="evidence" aria-labelledby="evidence-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="evidence-title">${t('landing.evidence.title')}</h2>
          <p>${t('landing.evidence.lead', { count: tp('plural.interviews', interviews.length) })}</p>
        </header>
        <ul class="quotes">${interviews.map((interview) => html`
          <li class="window quote">
            <blockquote><p>${t('app.quote', { text: interview.quote[lang] })}</p></blockquote>
            <p class="quote-who">${interview.who[lang]}, <span class="quote-where">${interview.where[lang]}</span>${interview.date ? ` · ${formatDate(interview.date)}` : ''}</p>
          </li>`)}</ul>
      </div>
    </section>`;
}

function solutionSection() {
  return html`
    <section class="section" id="solution" aria-labelledby="solution-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="solution-title">${t('landing.solution.title')}</h2>
          <p>${t('landing.solution.lead')}</p>
        </header>
        <ul class="capabilities">${CAPABILITIES.map(({ key, screen }) => html`
          <li class="capability capability--${key}">
            ${key === 'network' ? routeStrip() : ''}
            <h3>${t(`landing.cap.${key}.title`)}</h3>
            <p>${t(`landing.cap.${key}.body`)}</p>
            <a href="${demoHref(screen)}" aria-label="${t('landing.cap.seeLabel', { feature: t(`landing.cap.${key}.title`) })}">${t('landing.cap.see')}</a>
          </li>`)}</ul>
        <p class="offline-line">${t('landing.solution.offline')}</p>
      </div>
    </section>`;
}

/** @param {LandingModel} model */
function demoSection(model) {
  return html`
    <section class="section" id="demo" aria-labelledby="demo-title">
      <div class="section-inner demo-grid">
        <div class="demo-copy">
          <h2 id="demo-title">${t('landing.demo.title')}</h2>
          <p>${t('landing.demo.lead', { date: formatDate(model.today, 'long') })}</p>
          <ol class="numbered">${TRY_STEPS.map(({ key, screen }) => html`
            <li>
              <h3><a href="${demoHref(screen)}">${t(`landing.demo.${key}.title`)}</a></h3>
              <p>${t(`landing.demo.${key}.body`)}</p>
            </li>`)}</ol>
          <a class="btn btn--primary btn--hero" href="${demoHref('today')}">${t('landing.cta.demo')}</a>
        </div>
        <div class="window demo-preview">
          <iframe src="${demoHref('today')}" title="${t('landing.demo.previewTitle')}" tabindex="-1" aria-hidden="true" inert></iframe>
        </div>
      </div>
    </section>`;
}

/** @param {LandingModel} model */
function aiSection(model) {
  const { accuracy, dish } = model;
  return html`
    <section class="section" id="ai" aria-labelledby="ai-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="ai-title">${t('landing.ai.title')}</h2>
          <p>${t('landing.ai.lead')}</p>
        </header>
        <div class="window ai-check">
          <div class="ai-check-copy">
            <h3>${t('landing.ai.check.title')}</h3>
            <dl class="versus">
              <div class="is-best"><dt>${t('landing.ai.check.model')}</dt><dd class="kpi-value">${formatPct(accuracy.wape)}</dd></div>
              <div><dt>${t('landing.ai.check.baseline')}</dt><dd class="kpi-value">${formatPct(accuracy.baselineWape)}</dd></div>
            </dl>
            <p>${t('landing.ai.check.body', { model: formatPct(accuracy.wape), baseline: formatPct(accuracy.baselineWape) })}</p>
            <p class="note">${t('landing.ai.check.note')}</p>
          </div>
          <figure class="ai-check-chart">
            ${tileBars({ actual: dish.history, forecast: dish.forecast, label: t('landing.ai.chart.label', { dish: dishName(SHOWCASE_DISH) }) })}
            <figcaption>
              <ul class="legend">
                <li><i class="legend-tile sold" aria-hidden="true"></i>${t('landing.ai.chart.sold')}</li>
                <li><i class="legend-tile ghost" aria-hidden="true"></i>${t('landing.ai.chart.forecast')}</li>
              </ul>
              <p class="note">${t('landing.ai.chart.caption', { dish: dishName(SHOWCASE_DISH) })}</p>
            </figcaption>
          </figure>
        </div>
        <div class="window table-scroll">
          <table class="table algorithms">
            <caption class="visually-hidden">${t('landing.ai.table.caption')}</caption>
            <thead><tr>
              <th scope="col">${t('landing.ai.col.name')}</th>
              ${ALGORITHM_COLUMNS.map((column) => html`<th scope="col">${t(`landing.ai.col.${column}`)}</th>`)}
            </tr></thead>
            <tbody>${ALGORITHMS.map((key) => html`<tr>
              <th scope="row">${t(`landing.ai.${key}.name`)}</th>
              ${ALGORITHM_COLUMNS.map((column) => html`<td data-label="${t(`landing.ai.col.${column}`)}">${t(`landing.ai.${key}.${column}`)}</td>`)}
            </tr>`)}</tbody>
          </table>
        </div>
        <p class="note">${t('landing.ai.note')}</p>
      </div>
    </section>`;
}

/**
 * @param {import('../../data/competitors.js').Cell} cell
 * @param {string} label who and what, for the source link's accessible name
 */
function compareCell(cell, label) {
  if (cell.value === 'no-public') {
    return html`<td><span class="verdict verdict--none"><i aria-hidden="true"></i>${t('compare.value.noPublic')}</span></td>`;
  }
  const verdict = cell.value === 'yes' ? t('compare.value.yes') : t('compare.value.partial');
  return html`<td>
    <span class="verdict verdict--${cell.value}"><i aria-hidden="true"></i>${verdict}</span>
    ${cell.noteKey ? html`<span class="verdict-note">${t(cell.noteKey)}</span>` : ''}
    <a class="source-link" href="${cell.sourceUrl ?? ''}" target="_blank" rel="noopener" aria-label="${t('compare.sourceLabel', { what: label })}">${t('compare.source')}</a>
  </td>`;
}

function compareSection() {
  return html`
    <section class="section" id="compare" aria-labelledby="compare-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="compare-title">${t('landing.compare.title')}</h2>
          <p>${t('landing.compare.lead')}</p>
        </header>
        <div class="window table-scroll">
          <table class="table compare">
            <caption class="visually-hidden">${t('landing.compare.caption')}</caption>
            <thead><tr>
              <th scope="col">${t('landing.compare.feature')}</th>
              <th scope="col" class="is-matrix">Matrix</th>
              ${COMPETITORS.map((c) => html`<th scope="col">${c.name}</th>`)}
            </tr></thead>
            <tbody>${ROWS.map((row) => html`<tr data-row="${row}">
              <th scope="row">${t(`compare.row.${row}`)}</th>
              <td class="is-matrix">
                <span class="verdict verdict--yes"><i aria-hidden="true"></i>${t('compare.value.yes')}</span>
                <a class="source-link" href="${demoHref(MATRIX_SCREEN[row])}" aria-label="${t('compare.demoLabel', { what: t(`compare.row.${row}`) })}">${t('compare.inDemo')}</a>
              </td>
              ${COMPETITORS.map((c) => compareCell(c.cells[row], `${c.name}: ${t(`compare.row.${row}`)}`))}
            </tr>`)}</tbody>
          </table>
        </div>
        <p class="note">${t('landing.compare.note', { date: formatDate(CHECKED_ON, 'full') })}</p>
      </div>
    </section>`;
}

function nextSection() {
  return html`
    <section class="section" id="next" aria-labelledby="next-title">
      <div class="section-inner next-grid">
        <div>
          <h2 id="next-title">${t('landing.next.title')}</h2>
          <p>${t('landing.next.impact', estimateRange())} ${sourceLink('businesstat')}</p>
          <h3 class="subhead">${t('landing.next.districtTitle')}</h3>
          <p>${t('landing.next.district')}</p>
        </div>
        <div>
          <h3 class="subhead">${t('landing.next.planTitle')}</h3>
          <ol class="numbered plan">${NEXT_STEPS.map((key) => html`
            <li>
              <h4>${t(`landing.next.${key}.title`)}</h4>
              <p>${t(`landing.next.${key}.body`)}</p>
            </li>`)}</ol>
        </div>
      </div>
    </section>`;
}

/**
 * The page between the header and the footer.
 * @param {LandingModel} model
 * @param {{ phase: HeroPhase }} options
 */
export function pageView(model, { phase }) {
  return html`
    ${heroSection(model, phase)}
    ${problemSection()}
    ${evidenceSection(model.interviews)}
    ${solutionSection()}
    ${networkSection(model.story, model.joint)}
    ${demoSection(model)}
    ${aiSection(model)}
    ${compareSection()}
    ${nextSection()}`;
}

export function footerView() {
  return html`
    <div class="site-footer-inner">
      <div class="footer-brand">
        <a class="logo" href="#top" aria-label="${t('landing.home')}">${logoMark()}<span>Matrix</span></a>
        <p>${t('landing.footer.project')}</p>
        <p class="note">${t('landing.footer.demoNote')}</p>
        ${REPO_URL ? html`<p><a href="${REPO_URL}" rel="noopener">${t('landing.footer.repo')}</a></p>` : ''}
        ${langSwitch()}
      </div>
      <div>
        <h2 class="footer-title">${t('landing.footer.sources')}</h2>
        <ul class="sources">${SOURCES.map((s) => html`<li><a href="${s.url}" target="_blank" rel="noopener">${t(s.labelKey)}</a></li>`)}</ul>
      </div>
    </div>`;
}

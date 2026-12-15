// @ts-check
// The landing page: renders the sections, switches the language in place and
// plays the hero's deal. Figures come from one demo morning built in memory.

import { initLang, saveLang, getLang, t, formatSom, applyTranslations } from '../../i18n/index.js';
import { render, delegate } from '../dom.js';
import { interviews } from '../../data/evidence.js';
import { localIsoDate, browserStorage, prefersReducedMotion, registerServiceWorker } from '../env.js';
import { landingModel, pageView, headerView, footerView } from './sections.js';
import { applyTheme, currentTheme, switchTheme } from '../theme.js';
import { heroView, routeMs, venueName } from './hero-mosaic.js';

/** @typedef {import('./hero-mosaic.js').HeroPhase} HeroPhase */

/** Pause after the last tile glazes before the deal reads as confirmed. */
const CONFIRM_PAUSE_MS = 200;

/** @param {string} id */
function element(id) {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
}

const store = browserStorage();
initLang(window.location.search, store);
applyTheme(document, currentTheme(document));
const model = landingModel(localIsoDate(), { interviews });
const els = { header: element('site-header'), page: element('page'), footer: element('site-footer'), status: element('hero-status') };

/** @type {HeroPhase} */
let phase = 'idle';
let timer = 0;
let frame = 0;

function stopHero() {
  window.clearTimeout(timer);
  window.cancelAnimationFrame(frame);
}

function renderAll() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('landing.meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('landing.meta.description'));
  applyTranslations(document.body);
  render(els.header, headerView(currentTheme(document)));
  render(els.page, pageView(model, { phase }));
  render(els.footer, footerView());
}

/**
 * Re-renders the hero alone, keeping focus in the offer window if it was there.
 * @param {HeroPhase} next
 */
function setPhase(next) {
  phase = next;
  const stage = document.getElementById('hero-stage');
  if (!stage || !model.story) return;
  const hadFocus = stage.contains(document.activeElement);
  render(stage, heroView(model.story, phase));
  if (hadFocus) document.getElementById('offer-title')?.focus({ preventScroll: true });
}

/** @param {ParentNode} root @param {string} selector */
function focusFirst(root, selector) {
  const target = root.querySelector(selector);
  if (target instanceof HTMLElement) target.focus();
}

/** @param {string} text */
function announce(text) {
  els.status.textContent = text;
}

/**
 * Counts the saving up while the route is drawn, easing out.
 * @param {number} to tyiyn
 * @param {number} ms
 */
function countUp(to, ms) {
  const start = performance.now();
  /** @param {number} now */
  const step = (now) => {
    const progress = Math.min(1, (now - start) / ms);
    const counter = document.querySelector('.saved-value');
    if (counter) counter.textContent = formatSom(Math.round(to * (1 - (1 - progress) ** 3)));
    if (progress < 1) frame = window.requestAnimationFrame(step);
  };
  frame = window.requestAnimationFrame(step);
}

function confirmDeal() {
  const story = model.story;
  if (!story) return;
  setPhase('done');
  announce(`${t('landing.hero.doneTitle', { venue: venueName(story, story.chosen.venueId) })}. ${t('landing.hero.saved')}: ${formatSom(story.savedTyiyn)}.`);
}

/** @type {Record<string, (element: HTMLElement, event: Event) => void>} */
const HANDLERS = {
  'hero-offer'() {
    const story = model.story;
    if (!story) return;
    stopHero();
    if (prefersReducedMotion()) {
      confirmDeal();
      return;
    }
    setPhase('running');
    announce(t('landing.hero.waiting', { venue: venueName(story, story.chosen.venueId) }));
    const ms = routeMs(story);
    countUp(story.savedTyiyn, ms);
    timer = window.setTimeout(confirmDeal, ms + CONFIRM_PAUSE_MS);
  },
  'hero-reset'() {
    stopHero();
    setPhase('idle');
    announce('');
    focusFirst(els.page, '[data-action="hero-offer"]');
  },
  'switch-lang'(button) {
    const inFooter = els.footer.contains(button);
    saveLang(getLang() === 'en' ? 'ru' : 'en', store);
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', getLang());
      window.history.replaceState(null, '', url);
    }
    if (phase === 'running') {
      stopHero();
      phase = 'done';
    }
    renderAll();
    focusFirst(inFooter ? els.footer : els.header, '[data-action="switch-lang"]');
  },
  'switch-theme'(button) {
    button.setAttribute('aria-pressed', String(switchTheme(document, store) === 'dark'));
  },
};

delegate(document.body, 'click', (action) => HANDLERS[action]);

renderAll();
if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
registerServiceWorker();

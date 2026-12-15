// @ts-check
// Starts the demo app: loads today's demo state, wires the store to the
// screens, and runs typed and spoken commands through the same path.

import { createDemoState } from '../../data/demo.js';
import { createStorage, initState, STORAGE_KEY } from '../../state/storage.js';
import { createStore } from '../../state/store.js';
import { answerCommand } from '../../state/selectors.js';
import { parseCommand } from '../../core/commands.js';
import { initLang, saveLang, getLang, t, applyTranslations } from '../../i18n/index.js';
import { html, render, delegate } from '../dom.js';
import { createRouter } from '../router.js';
import { createVoice, speak } from '../voice.js';
import { localIsoDate, browserStorage, registerServiceWorker } from '../env.js';
import { applyTheme, currentTheme, switchTheme } from '../theme.js';
import { describeAnswer } from './answer.js';
import { railView, topbarView } from './layout.js';
import { todayScreen } from './screens/today.js';
import { networkScreen } from './screens/network.js';
import { posScreen } from './screens/pos.js';
import { stockScreen } from './screens/stock.js';
import { recipesScreen } from './screens/recipes.js';
import { forecastScreen } from './screens/forecast.js';
import { insightsScreen } from './screens/insights.js';

/** @typedef {import('./screen.js').Screen} Screen */
/** @typedef {import('./screen.js').Ctx} Ctx */

/** @type {Screen[]} */
const SCREENS = [todayScreen, networkScreen, posScreen, stockScreen, recipesScreen, forecastScreen, insightsScreen];
const TOAST_MS = 8000;

/** @param {string} id */
function element(id) {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
}

const today = localIsoDate();
const localStore = browserStorage();
initLang(window.location.search, localStore);
applyTheme(document, currentTheme(document));
const storage = createStorage(localStore);
const store = createStore(initState(storage, today, createDemoState), {
  onChange: (state) => storage.save(STORAGE_KEY, state),
});

const els = { rail: element('rail'), topbar: element('topbar'), screen: element('screen'), toast: element('toast') };

/** @type {Map<string, Record<string, any>>} */
const viewState = new Map();
let currentId = SCREENS[0].id;
/** @type {number | undefined} */
let toastTimer;

const currentScreen = () => SCREENS.find((s) => s.id === currentId) ?? SCREENS[0];

/** @param {string} id */
function uiFor(id) {
  let ui = viewState.get(id);
  if (!ui) {
    ui = {};
    viewState.set(id, ui);
  }
  return ui;
}

const router = createRouter(SCREENS.map((s) => s.id), SCREENS[0].id, (id) => {
  currentId = id;
  renderRail();
  renderScreen();
  els.screen.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

/**
 * @param {string} message
 * @param {string} [question] what the person asked, echoed above the answer
 */
function notify(message, question) {
  render(els.toast, html`${question ? html`<p class="toast-question">${t('app.quote', { text: question })}</p>` : ''}<p>${message}</p>`);
  els.toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove('is-visible'), TOAST_MS);
}

/**
 * @param {string} text
 * @param {{ spoken?: boolean }} [options]
 */
function runCommand(text, { spoken = false } = {}) {
  const state = store.getState();
  const answer = answerCommand(state, parseCommand(text, state.ingredients), today);
  if (answer.action) store.dispatch(answer.action.type, answer.action.payload);
  const message = describeAnswer(answer);
  notify(message, text);
  if (spoken) speak(message, getLang());
}

/** @returns {Ctx} */
function context() {
  return {
    today,
    getState: store.getState,
    dispatch: store.dispatch,
    navigate: router.navigate,
    notify,
    runCommand: (text) => runCommand(text),
    ui: uiFor(currentId),
    rerender: renderScreen,
  };
}

function renderRail() {
  render(els.rail, railView(SCREENS, currentId));
}

function renderTopbar() {
  render(els.topbar, topbarView({ venueNameKey: store.getState().venue.nameKey, today, voiceSupported: voice.supported, theme: currentTheme(document) }));
}

/**
 * A selector that finds the same control again after a re-render.
 * @param {Element | null} el
 */
function focusKeyOf(el) {
  if (!(el instanceof HTMLElement) || !els.screen.contains(el)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const { action, id } = el.dataset;
  if (!action) return null;
  return `[data-action="${CSS.escape(action)}"]${id ? `[data-id="${CSS.escape(id)}"]` : ''}`;
}

function renderScreen() {
  const screen = currentScreen();
  const focusKey = focusKeyOf(document.activeElement);
  render(els.screen, screen.view(store.getState(), context()));
  document.title = `${t(screen.titleKey)} · Matrix`;
  const again = focusKey ? els.screen.querySelector(focusKey) : null;
  if (again instanceof HTMLElement) again.focus({ preventScroll: true });
}

function renderAll() {
  document.documentElement.lang = getLang();
  applyTranslations(document);
  renderRail();
  renderTopbar();
  renderScreen();
}

const voice = createVoice({
  getLang,
  onText: (text) => runCommand(text, { spoken: true }),
  onState: (state) => {
    document.querySelector('[data-action="voice"]')?.setAttribute('aria-pressed', String(state === 'listening'));
    if (state === 'listening') notify(t('app.voice.listening'));
    if (state === 'error') notify(t('app.voice.error'));
  },
});

/** @type {Record<string, (element: HTMLElement, event: Event) => void>} */
const GLOBAL_HANDLERS = {
  'switch-lang': () => {
    saveLang(getLang() === 'en' ? 'ru' : 'en', localStore);
    renderAll();
  },
  'switch-theme': (button) => {
    button.setAttribute('aria-pressed', String(switchTheme(document, localStore) === 'dark'));
  },
  'reset-demo': () => {
    viewState.clear();
    store.reset(createDemoState({ today }));
    notify(t('app.resetDone'));
  },
  voice: () => voice.start(),
  'run-example': (el) => runCommand(el.dataset.text ?? ''),
  command: (form) => {
    const input = /** @type {HTMLInputElement} */ (/** @type {HTMLFormElement} */ (form).elements.namedItem('command'));
    const text = input.value.trim();
    if (!text) return;
    runCommand(text);
    input.value = '';
  },
};

/**
 * The event a `data-action` element acts on: forms on submit, fields on
 * change, everything else on click.
 * @param {HTMLElement} el
 */
function triggerOf(el) {
  if (el instanceof HTMLFormElement) return 'submit';
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) return 'change';
  return 'click';
}

/** @param {string} action */
function handlerFor(action) {
  if (GLOBAL_HANDLERS[action]) return GLOBAL_HANDLERS[action];
  const handler = currentScreen().handlers?.[action];
  return handler ? (/** @type {HTMLElement} */ el, /** @type {Event} */ event) => handler(context(), el, event) : undefined;
}

for (const type of ['click', 'submit', 'change']) {
  delegate(document.body, type, (action) => {
    const handler = handlerFor(action);
    if (!handler) return undefined;
    return (el, event) => {
      if (triggerOf(el) !== type) return;
      if (type === 'submit') event.preventDefault();
      handler(el, event);
    };
  });
}

store.subscribe(renderScreen);
currentId = router.current();
renderAll();
registerServiceWorker();

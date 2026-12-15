// @ts-check
// The app frame: navigation rail and top bar with the command field.

import { html, raw } from '../dom.js';
import { t, getLang, formatDate } from '../../i18n/index.js';
import { logoMark } from '../tiles.js';
import { themeSwitch } from '../theme.js';

/** A microphone drawn from square tesserae, like every other graphic. */
const MIC_ICON = raw('<svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true" focusable="false"><g fill="currentColor"><rect x="5" y="0" width="6" height="11"/><rect x="1" y="7" width="2" height="5"/><rect x="13" y="7" width="2" height="5"/><rect x="3" y="12" width="10" height="2"/><rect x="7" y="14" width="2" height="4"/><rect x="4" y="18" width="8" height="2"/></g></svg>');

/**
 * @param {import('./screen.js').Screen[]} screens
 * @param {string} currentId
 */
export function railView(screens, currentId) {
  return html`
    <a class="logo" href="index.html" aria-label="${t('app.home')}">${logoMark()}<span>Matrix</span></a>
    <nav aria-label="${t('app.navLabel')}">
      <ul>
        ${screens.map((screen) => html`<li><a href="#/${screen.id}" aria-current="${screen.id === currentId ? 'page' : 'false'}">${t(screen.titleKey)}</a></li>`)}
      </ul>
    </nav>
    <div class="rail-foot">
      <p>${t('app.demoNote')}</p>
      <a href="index.html">${t('app.aboutLink')}</a>
    </div>`;
}

/**
 * @param {{ venueNameKey: string, today: string, voiceSupported: boolean, theme: import('../theme.js').Theme }} input
 */
export function topbarView({ venueNameKey, today, voiceSupported, theme }) {
  const other = getLang() === 'en' ? 'ru' : 'en';
  return html`
    <div class="venue">
      <p class="venue-name">${t(venueNameKey)} <span class="demo-label">${t('demo.label')}</span></p>
      <p class="venue-date">${formatDate(today, 'long')}</p>
    </div>
    <form class="command" data-action="command" role="search">
      <label class="visually-hidden" for="command-input">${t('app.command.label')}</label>
      <input class="input" id="command-input" name="command" autocomplete="off" placeholder="${t('app.command.placeholder')}">
      ${voiceSupported
        ? html`<button class="btn btn--outline mic" type="button" data-action="voice" aria-pressed="false" aria-label="${t('app.voice.start')}" title="${t('app.voice.note')}">${MIC_ICON}</button>`
        : ''}
      <button class="btn btn--primary" type="submit">${t('app.command.submit')}</button>
    </form>
    ${themeSwitch(theme)}
    <button class="btn btn--outline lang-tile" type="button" data-action="switch-lang" lang="${other}" aria-label="${t('app.langSwitchLabel')}">${t('app.langOther')}</button>
    <button class="btn btn--quiet" type="button" data-action="reset-demo">${t('app.reset')}</button>`;
}

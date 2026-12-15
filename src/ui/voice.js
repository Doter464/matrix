// @ts-check
// Thin wrapper over the browser's Web Speech API (Chrome and Edge).
// Recognition runs in the browser's own speech service; the typed command
// field does the same job everywhere, offline included.

/** @typedef {'listening' | 'idle' | 'error'} VoiceState */

const SPEECH_LANG = { en: 'en-US', ru: 'ru-RU' };

/**
 * @param {{ getLang: () => 'en' | 'ru', onText: (text: string) => void, onState: (state: VoiceState, detail?: string) => void }} options
 */
export function createVoice({ getLang, onText, onState }) {
  const speechWindow = /** @type {any} */ (window);
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return { supported: false, start() {}, stop() {} };

  /** @type {any} */
  let recognition = null;
  return {
    supported: true,
    start() {
      recognition?.abort();
      recognition = new Recognition();
      recognition.lang = SPEECH_LANG[getLang()];
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (/** @type {any} */ event) => onText(event.results[0][0].transcript);
      recognition.onerror = (/** @type {any} */ event) => onState('error', event.error);
      recognition.onend = () => onState('idle');
      onState('listening');
      recognition.start();
    },
    stop() {
      recognition?.stop();
    },
  };
}

/**
 * Reads an answer aloud, if the browser can.
 * @param {string} text
 * @param {'en' | 'ru'} lang
 */
export function speak(text, lang) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[lang];
  window.speechSynthesis.speak(utterance);
}

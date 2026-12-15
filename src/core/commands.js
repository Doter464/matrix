// @ts-check
import { PRICE_BASE } from './money.js';

/** @typedef {import('./units.js').BaseUnit} BaseUnit */
/** @typedef {'stock' | 'add' | 'sales' | 'expiring' | 'unknown'} Intent */
/** @typedef {{ intent: Intent, ingredientId?: string, qty?: number, unit?: BaseUnit }} Command */
/** @typedef {{ id: string, unit: BaseUnit, names: { en: string[], ru: string[] } }} NamedIngredient */

/**
 * Word stems per intent, both languages at once (a manager may mix them).
 * Checked in this order, so "сколько продаж" is a sales question, not a stock one.
 * @type {[Intent, string[]][]}
 */
const INTENTS = [
  ['add', ['добав', 'приход', 'принял', 'приня', 'add', 'receiv']],
  ['expiring', ['срок', 'истека', 'истёк', 'истек', 'просроч', 'expir']],
  ['sales', ['продаж', 'выручк', 'отчет', 'sales', 'revenue', 'report']],
  ['stock', ['сколько', 'остал', 'остат', 'how much', 'how many', 'left', 'in stock']],
];

/** Spoken units → base unit and multiplier. Longer words come first inside each pattern. */
const UNITS = [
  { pattern: 'мл|ml|миллилитр\\p{L}*|millilit\\p{L}*', unit: /** @type {BaseUnit} */ ('ml'), factor: 1 },
  { pattern: 'литр\\p{L}*|liter\\p{L}*|litre\\p{L}*|л|l', unit: /** @type {BaseUnit} */ ('ml'), factor: 1000 },
  { pattern: 'кг|kg|кило\\p{L}*|kilo\\p{L}*', unit: /** @type {BaseUnit} */ ('g'), factor: 1000 },
  { pattern: 'грамм\\p{L}*|gram\\p{L}*|гр|г|g', unit: /** @type {BaseUnit} */ ('g'), factor: 1 },
  { pattern: 'штук\\p{L}*|шт|pcs|pieces?', unit: /** @type {BaseUnit} */ ('pcs'), factor: 1 },
];

/**
 * A number as typed or spoken: "1,500" and "1 500" group thousands (exactly three
 * digits after the separator); otherwise a comma or a dot is the decimal mark ("1,5").
 */
const NUMBER = String.raw`\d{1,3}(?:[,   ]\d{3})+(?!\d)(?:\.\d+)?|\d+(?:[.,]\d+)?`;

const QUANTITY = new RegExp(`(${NUMBER})\\s*(${UNITS.map((u) => u.pattern).join('|')})?(?!\\p{L})`, 'u');

/** @param {string} digits as matched by NUMBER */
const toNumber = (digits) => {
  const grouped = /^\d{1,3}(?:[,   ]\d{3})+(?:\.\d+)?$/u.test(digits);
  return Number(grouped ? digits.replace(/[,   ]/gu, '') : digits.replace(',', '.'));
};

/** @param {string} text */
const normalize = (text) => text.toLowerCase().replaceAll('ё', 'е');

/** @param {string} value */
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Where `stem` starts a word in `text` ("молок" in "молока", but "tea" not in "instead"), or -1.
 * @param {string} text
 * @param {string} stem
 */
const wordStart = (text, stem) => text.search(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(normalize(stem))}`, 'u'));

/**
 * @param {string} text normalized
 * @param {string} stem
 */
const startsWord = (text, stem) => wordStart(text, stem) !== -1;

/**
 * The longest matching name wins ("oat milk" over "milk"); between names of equal
 * length the one said first does, since a modifier comes before its noun
 * ("овсяного молока").
 * @param {string} text normalized
 * @param {NamedIngredient[]} ingredients
 * @returns {NamedIngredient | undefined}
 */
function findIngredient(text, ingredients) {
  let best;
  let bestLength = 0;
  let bestIndex = Infinity;
  for (const ingredient of ingredients) {
    for (const name of [...ingredient.names.en, ...ingredient.names.ru]) {
      const index = wordStart(text, name);
      if (index === -1) continue;
      if (name.length > bestLength || (name.length === bestLength && index < bestIndex)) {
        best = ingredient;
        bestLength = name.length;
        bestIndex = index;
      }
    }
  }
  return best;
}

/**
 * @param {string} text normalized
 * @param {NamedIngredient | undefined} ingredient
 * @returns {{ qty: number, unit: BaseUnit } | undefined}
 */
function findQuantity(text, ingredient) {
  const match = QUANTITY.exec(text);
  if (!match) return undefined;
  const number = toNumber(match[1]);
  const spoken = match[2];
  if (spoken) {
    const unit = UNITS.find((u) => new RegExp(`^(?:${u.pattern})$`, 'u').test(spoken));
    if (unit) return { qty: Math.round(number * unit.factor), unit: unit.unit };
  }
  // "add 3 milk": a bare number means litres, kilograms or pieces of that ingredient.
  if (ingredient) return { qty: Math.round(number * PRICE_BASE[ingredient.unit]), unit: ingredient.unit };
  return undefined;
}

/**
 * Turns a typed or spoken request into a command. Simple keyword rules, no
 * external service: works offline and the same way every time.
 * @param {string} rawText
 * @param {NamedIngredient[]} ingredients
 * @returns {Command}
 */
export function parseCommand(rawText, ingredients) {
  const text = normalize(rawText);
  const found = INTENTS.find(([, stems]) => stems.some((stem) => startsWord(text, stem)));
  /** @type {Command} */
  const command = { intent: found ? found[0] : 'unknown' };
  if (command.intent === 'unknown' || command.intent === 'sales' || command.intent === 'expiring') return command;

  const ingredient = findIngredient(text, ingredients);
  if (ingredient) command.ingredientId = ingredient.id;
  if (command.intent === 'add') {
    const quantity = findQuantity(text, ingredient);
    if (quantity) Object.assign(command, quantity);
  }
  return command;
}

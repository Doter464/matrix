// @ts-check

/** @typedef {{ en: string, ru: string }} Text */

/**
 * @typedef {Object} Interview
 * @property {Text} who Who was interviewed: role and type of business.
 * @property {Text} where District of Bishkek.
 * @property {Text} quote The respondent's words: ru as said, en translated.
 * @property {number} [monthlyLossSom] Monthly write-off cost in Kyrgyz som, only if the person named it.
 * @property {string} [date] Interview date, ISO format YYYY-MM-DD, only if it was recorded.
 */

// The landing page shows the Evidence section only when this array has entries.
// Add only real interviews; the full records are in evidence/interviews.md.
// The site names the role and district, never the person or the shop.
/** @type {Interview[]} */
export const interviews = [
  {
    who: { en: 'Owner of a grocery shop', ru: 'Владелец продуктового магазина' },
    where: { en: 'Orto-Sai market', ru: 'рынок Орто-Сай' },
    quote: {
      ru: 'Если товар качественный и срок годности ещё позволяет его использовать или продать, почему нет? Это лучше, чем терять деньги.',
      en: 'If the goods are good quality and the date still lets you use or sell them, why not? It’s better than losing money.',
    },
  },
  {
    who: { en: 'Shop assistant at a grocery shop', ru: 'Продавец продуктового магазина' },
    where: { en: '10th microdistrict', ru: '10-й микрорайон' },
    quote: {
      ru: 'Хотелось бы меньше заниматься ручными проверками и быстрее получать информацию о товарах, которые заканчиваются или скоро испортятся.',
      en: 'I’d like to spend less time on checks by hand and hear sooner about goods that are running out or about to go off.',
    },
  },
  {
    who: { en: 'Sales assistant and shift manager at a minimarket', ru: 'Продавец-администратор минимаркета' },
    where: { en: 'Dzhal', ru: 'мкр. Джал' },
    quote: {
      ru: 'Стараемся поставить на видное место или сделать скидку, чтобы быстрее разобрали. Если не успеваем продать\u00a0- приходится выбрасывать. Иногда помогает, если кто-то из соседних точек зайдёт за продуктами оптом.',
      en: 'We try to put it where people see it or give a discount so it goes faster. If we don’t sell it in time, we have to throw it away. Sometimes it helps when someone from a business nearby comes in to buy in bulk.',
    },
  },
  {
    who: { en: 'Baker and sales assistant at a small bakery', ru: 'Пекарь-продавец мини-пекарни' },
    where: { en: '7th microdistrict', ru: '7-й микрорайон' },
    quote: {
      ru: 'Редко но в час пик, когда нужно срочно перехватить пару пачек масла или молока. Нам для теста и крема не страшно, если у продукта до конца срока осталось два-три дня, но в магазине приходится брать по обычной цене.',
      en: 'Rarely, but at rush hour, when we urgently need to grab a couple of packs of butter or milk. For dough and cream we don’t mind if the product has two or three days left, but in a shop we have to pay the normal price.',
    },
  },
  {
    who: { en: 'In charge of goods and stock at a grocery shop', ru: 'Отвечает за товары и склад в продуктовом магазине' },
    where: { en: 'Bokonbaev Street', ru: 'ул. Боконбаева' },
    quote: {
      ru: 'Кассовая система помогает учитывать продажи, но хотелось бы иметь отдельный инструмент, который анализировал бы эту информацию и показывал, сколько товара примерно понадобится в ближайшие дни.',
      en: 'The till helps us keep track of sales, but we’d like a separate tool that analyses this and shows roughly how much stock we’ll need in the next few days.',
    },
  },
];

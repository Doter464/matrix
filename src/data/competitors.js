// @ts-check
// What iiko, Poster and r_keeper offer, as found in their own public pages and
// documentation. A feature we could not find is "no-public": the table says
// "not found in public materials", never "no".

/** @typedef {'techcards' | 'stock' | 'offline' | 'forecast' | 'suppliers' | 'surplusExchange' | 'jointPurchase'} RowKey */
/** @typedef {{ value: 'yes' | 'partial' | 'no-public', sourceUrl?: string, noteKey?: string }} Cell */

/** Rows of the comparison, in the order the table shows them. */
export const ROWS = /** @type {const} */ (['techcards', 'stock', 'offline', 'forecast', 'suppliers', 'surplusExchange', 'jointPurchase']);

/** The day the sources below were last checked. */
export const CHECKED_ON = '2026-12-15';

/** @type {Cell} */
const NOT_FOUND = Object.freeze({ value: 'no-public' });

/** @type {{ id: string, name: string, cells: Record<RowKey, Cell> }[]} */
export const COMPETITORS = [
  {
    id: 'iiko',
    name: 'iiko',
    cells: {
      techcards: { value: 'yes', sourceUrl: 'https://ru.iiko.help/articles/iikochain-6-1/topic-250' },
      stock: { value: 'yes', sourceUrl: 'https://ru.iiko.help/resources/Storage/archive/PDF/RU_iikoOffice_7.3.pdf' },
      offline: { value: 'yes', sourceUrl: 'https://ru.iiko.help/resources/Storage/archive/PDF/RU_iikoOffice_7.3.pdf' },
      forecast: { value: 'yes', sourceUrl: 'https://spark.ru/startup/iiko/blog/90034/gde-dengi-v-idealnom-sklade' },
      suppliers: { value: 'partial', sourceUrl: 'https://spark.ru/startup/iiko/blog/90041/gde-dengi-v-kontrole-zakupochnih-tsen', noteKey: 'compare.note.iikoSuppliers' },
      surplusExchange: NOT_FOUND,
      jointPurchase: NOT_FOUND,
    },
  },
  {
    id: 'poster',
    name: 'Poster',
    cells: {
      techcards: { value: 'yes', sourceUrl: 'https://knowledge-base.joinposter.com/en/how-the-cost-is-calculated-in-poster' },
      stock: { value: 'yes', sourceUrl: 'https://knowledge-base.joinposter.com/en/how-to-view-product-and-ingredient-stock-levels' },
      offline: { value: 'partial', sourceUrl: 'https://knowledge-base.joinposter.com/en/does-poster-work-offline', noteKey: 'compare.note.posterOffline' },
      forecast: { value: 'partial', sourceUrl: 'https://joinposter.com/en/tour/addons/postie', noteKey: 'compare.note.posterForecast' },
      suppliers: { value: 'partial', sourceUrl: 'https://joinposter.com/en/applications/cost-report', noteKey: 'compare.note.posterSuppliers' },
      surplusExchange: NOT_FOUND,
      jointPurchase: NOT_FOUND,
    },
  },
  {
    id: 'rkeeper',
    name: 'r_keeper',
    cells: {
      techcards: { value: 'yes', sourceUrl: 'https://docs.rkeeper.ru/rklite/tehnologicheskaya-karta-27832607.html' },
      stock: { value: 'yes', sourceUrl: 'https://rkeeper.ru/products/store-house/' },
      offline: { value: 'yes', sourceUrl: 'https://rkeeper.ru/tariffs/' },
      forecast: { value: 'yes', sourceUrl: 'https://docs.rkeeper.ru/sh5/logistika-27841510.html' },
      suppliers: NOT_FOUND,
      surplusExchange: NOT_FOUND,
      jointPurchase: NOT_FOUND,
    },
  },
];

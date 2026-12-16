// @ts-check

/**
 * Published figures the landing page cites. Each label lives in the i18n
 * dictionaries under its key; `year` is given only where the source states it.
 * @type {{ id: string, labelKey: string, url: string, year?: number }[]}
 */
export const SOURCES = [
  {
    id: 'businesstat',
    labelKey: 'source.businesstat',
    url: 'https://marketing.rbc.ru/articles/15406/',
    year: 2024,
  },
  {
    id: 'twogis',
    labelKey: 'source.twogis',
    url: 'https://24.kg/english/318432_Number_of_catering_outlets_in_Kyrgyzstan_grows_by_over_50_percent_for_year/',
    year: 2025,
  },
  {
    id: 'natstat',
    labelKey: 'source.natstat',
    url: 'https://stat.gov.kg/media/files/6120daab-ec50-4c5d-a644-cf8a29347153.pdf',
    year: 2024,
  },
  {
    id: 'unep',
    labelKey: 'source.unep',
    url: 'https://www.unep.org/resources/publication/food-waste-index-report-2024',
    year: 2024,
  },
  {
    id: 'toast',
    labelKey: 'source.toast',
    url: 'https://pos.toasttab.com/blog/on-the-line/restaurant-food-cost-percentage',
  },
  {
    id: 'nory',
    labelKey: 'source.nory',
    url: 'https://nory.ai/blog/four-ways-to-reduce-food-waste-in-restaurants/',
  },
];

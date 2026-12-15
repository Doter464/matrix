# Matrix

Matrix is the till, stock and techcards for cafés and restaurants in Bishkek. It forecasts what will expire unused and offers it to the venues nearby that are about to buy the same thing. Venues also pool their orders to reach wholesale prices.

- **Landing page:** `index.html`: the problem, the network, how the AI works, a comparison with iiko, Poster and r_keeper, and next steps.
- **Live demo:** `app.html`: a fictional coffee shop on the morning of the day you open it.
- **Live link:** <https://doter464.github.io/matrix/> (demo: <https://doter464.github.io/matrix/app.html>)
- **Code:** <https://github.com/Doter464/matrix>

This is a hackathon project (Ala-Too International University, December 2026).

## Honest data

- The café, its sales and its neighbours in the demo are **fictional** and marked "Demo data" on every screen. They are generated in the browser from a fixed seed, relative to today's date.
- Market figures on the landing page come from the sources listed in its footer (`src/data/sources.js`). The loss estimate is our own calculation, and the page says so.
- Every cell in the comparison table links to the competitor's public page. A cell we could not source says "Not found in public materials", not "No" (`src/data/competitors.js`, checked on 2026-12-15).
- The quotes on the landing page come from five real interviews in Bishkek: four grocery shops and a small bakery. The full records are in `evidence/interviews.md`. Nothing in this repository is a made-up quote.

## Run it locally

The pages use ES modules, so they need a local web server. Opening `index.html` from disk does not work.

On Windows, with nothing to install:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/serve.ps1
```

Then open <http://localhost:5173/> for the landing page and <http://localhost:5173/app.html> for the demo. Any other static server works too, such as `npx serve` or `python -m http.server`.

After the first visit both pages work offline: a service worker (`sw.js`) keeps every file listed in `precache.json`. Voice input uses the browser's speech service and needs internet; typed questions work offline.

Both pages have a night theme. It follows the system setting until the visitor presses the moon button, which remembers the choice (`src/ui/theme.js`).

## Tests

- **In the browser:** start the server and open <http://localhost:5173/tests/>. The page shows `passed: N, failed: 0`.
- **With Node 22 or later:** `npm test` (it runs `node --test`). GitHub Actions runs the same command on every push (`.github/workflows/ci.yml`).

When you add a test file, also add it to `tests/all.js` so the browser runner picks it up. When you add a file that a page loads, add it to `precache.json`; a test fails if you forget.

## Publish on GitHub Pages

Git on the command line is not required.

1. Create a repository on GitHub and upload the project files through the web page ("Add file → Upload files") or with GitHub Desktop. Each team member commits their own work under their own name.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. After a minute the site is at `https://<user>.github.io/<repository>/`. Put that link at the top of this README.
4. Set `REPO_URL` in `src/config.js` to the repository address. The footer shows a link to it only when it is set.

## Add interviews

1. Use `evidence/interview-script.md` for the conversation and `evidence/interviews-template.md` for notes. Add the full record to `evidence/interviews.md`.
2. Add a quote to the `interviews` array in `src/data/evidence.js`: who (role and type of business), where (district), and the quote, each in English and Russian. Add the date only if it was recorded. Quote only people who agreed to it, and never name the person or the shop on the site.
3. The landing page shows the Evidence section as soon as the array has entries. A test checks there are five, so update `tests/landing.test.js` when you add more.

## How the AI works

No chatbot and no outside AI service. Small models and plain rules run in the browser on the café's own data:

| What | How | Where |
| --- | --- | --- |
| Sales forecast | Holt-Winters exponential smoothing with a weekly cycle, checked on the last 14 days against "same as last week" (WAPE) | `src/core/forecast.js` |
| Purchase order | Covers forecast use until the next delivery plus about a third of the shelf life | `src/core/reorder.js` |
| Surplus | Plays the forecast forward day by day, oldest batch first | `src/core/inventory.js` |
| Partner matching | Weighted score: need 35%, distance 25%, timing 25%, price 15% | `src/core/matching.js` |
| Shortages | Expected stock from techcards against the count, flagged above 3% and 100 som | `src/core/shortages.js` |
| Markdowns | Discount steps that stay above cost until the last day | `src/core/pricing.js` |
| Anti-crisis assistant | Splits a profit change into causes that add up exactly | `src/core/anticrisis.js` |
| Supplier comparison | Total cost divided by reliability; suppliers who cannot deliver in time go last | `src/core/suppliers.js` |
| Voice and text commands | Browser speech to text, then a rule-based parser (EN and RU) | `src/core/commands.js` |

## Project map

```text
index.html, app.html     the two pages
css/                     tokens.css (colours, type, spacing), base.css (shared), landing.css, app.css
src/core/                pure logic: no clock, no DOM; money in tyiyn, amounts in ml, g or pieces
src/data/                demo data generator, sources, competitors, interviews
src/state/               store, actions, selectors, saving to localStorage
src/i18n/                English and Russian copy, number and date formatting
src/ui/                  shared view helpers and the mosaic
src/ui/landing/          landing page sections and the hero
src/ui/app/              the demo app shell and its seven screens
sw.js, precache.json     offline support
manifest.webmanifest     name, icon and colours for the browser
tests/                   node:test files and the browser runner
tools/serve.ps1          local server for Windows
PRODUCT.md, DESIGN.md    product brief and design system
```

---

## По-русски

Matrix — касса, склад и техкарты для кафе и ресторанов Бишкека. Система прогнозирует, какие продукты не успеют использовать до конца срока, и предлагает их соседним заведениям, которые как раз собираются купить то же самое. Заведения также объединяют закупки, чтобы получить оптовую цену.

- `index.html` — лендинг, `app.html` — живое демо (вымышленная кофейня, данные помечены «Демо-данные»).
- **Запуск:** `powershell -NoProfile -ExecutionPolicy Bypass -File tools/serve.ps1`, затем <http://localhost:5173/>. Открыть файл с диска напрямую не получится: модулям нужен сервер.
- **Тесты:** <http://localhost:5173/tests/> в браузере или `npm test` (Node 22+).
- **Публикация:** загрузите файлы в репозиторий на GitHub (через сайт или GitHub Desktop), затем Settings → Pages → Deploy from a branch → `main`, `/ (root)`. Адрес репозитория впишите в `REPO_URL` в `src/config.js`.
- **Интервью:** пять настоящих бесед (четыре продуктовых магазина и мини-пекарня). Полные записи лежат в `evidence/interviews.md`, цитаты для сайта — в `src/data/evidence.js`. На сайте указаны роль и район, без имён и названий магазинов.
- **Ночная тема:** кнопка с луной в шапке сайта и демо. Пока её не нажали, тема следует настройке системы; выбор запоминается.
- После первого открытия обе страницы работают без интернета. Голосовой ввод использует сервис распознавания браузера и требует интернета.

# Product

## Platform

web

## Stack

delegated: static HTML, CSS and native ES-module JavaScript with no build step and no runtime dependencies; unit tests on Node's built-in `node:test`; hosted on GitHub Pages under a repo subpath (all paths relative). Chosen so nothing can break before the hackathon deadline, the repository stays short and readable for judges, and the live link works on any laptop.

## Users

- **Product users:** owners and managers of coffee shops, cafés and restaurants (HoReCa) in Bishkek, Kyrgyzstan. They run the venue from a computer at the counter or in the back office. Their jobs: sell, keep stock right, avoid spoilage write-offs, notice shortages, and buy the right amount at the right price.
- **Site audience:** mentors and jury of the Ala-Too International University hackathon (December 2026). They open the live demo link and the public repository on their own, with no team presentation, and check that the main user flow works. They score: a real problem with evidence; innovation for Bishkek, showing what already exists; AI as the core, with the model, the data and measured quality explained; technical implementation (working code, live demo, clean architecture, public repo); impact and feasibility; and a clear story in the order problem → evidence → solution → demo → next step.

## Product Purpose

Matrix helps independent HoReCa venues stop losing money on spoiled stock, unnoticed shortages and guesswork purchasing. On its own it is a till, a stock system and a set of recipe cards in one. Its network layer lets neighbouring venues rescue each other's surplus and buy together.

Success for the hackathon: a judge understands the problem, the network mechanism and how the AI works within a few minutes, and completes the main flow in the live demo without instructions.

## Positioning

- **All in one:** POS, inventory and techcards (recipe cards that deduct ingredients per dish sold), plus a smart layer, in one product that replaces the till system. It is not an add-on to one.
- **The network is the difference:**
  - Surplus at one venue (for example, 20 L of milk expiring in 2 days that the venue's own forecast says it will not use) is matched to a nearby venue that needs it.
  - Several venues pool orders to reach wholesale price tiers.
- **Transparent algorithms, not a chatbot:** every recommendation can show its inputs and reasoning. No external AI APIs.
- **Comparable products found:** none in Bishkek or the CIS that offer B2B surplus exchange or joint purchasing for HoReCa. The search was not exhaustive, so copy must say "we found no comparable service", never "there are no analogues".
- **Competitors to compare against:** iiko, Poster, r_keeper. All are mature POS systems; Matrix differs through the network and the transparent analytics. BAZAAR is not mentioned.

## Operating Context

- **Main demo flow, "a café's morning":**
  1. An expiry alert shows the projected surplus.
  2. The manager offers the surplus to the network.
  3. Partners are ranked with reasons; the manager picks one, and the simulated partner accepts.
  4. The prevented write-off is counted.
  5. A voice or text query ("How much milk is left?") answers with the updated stock.
- **Secondary flow:** sale at the till → ingredients deducted by techcard (first-expired, first-out) → stock count → shortage shown in units and som.
- **Network rules:** offers are anonymous, both sides confirm, payment and pickup happen directly between venues, and the system proposes joint purchases.
- **Offline:** till, stock and expiry tracking work without internet; the network, joint purchases and supplier prices sync once online.

## Capabilities and Constraints

**Capabilities**
1. Expiry control with dated batches, first-expired-first-out consumption, and alerts.
2. Shortage detection: expected usage from techcards compared with counted stock, in units and money.
3. Demand forecast and purchase suggestion: dish-level forecast turned into ingredient usage through techcards, with accuracy measured against a simple baseline.
4. Supplier comparison: landed price, lead time, reliability.
5. Smart markdowns for stock that will not sell before it expires.
6. Anti-crisis assistant: explains a profit change by cause and suggests actions.
7. Voice control in Russian and English.
8. Venue network: surplus exchange and joint purchasing.

**Constraints**
- Desktop web app; there is no phone app. The landing page must still read well on a phone.
- Languages: English (default) and Russian. No Kyrgyz.
- No external AI services. All intelligence is open statistics and rules that ship in the repository.
- Money is stored as integer tyiyn (1 som = 100 tyiyn); quantities as integer ml, g or pieces.
- Voice uses the browser's speech recognition (Chrome/Edge). A text command field is always available as a fallback.
- All demo data is fictional, generated relative to the current date, and labelled as demo data.

**Terminology:** techcard (recipe card), write-off, shortage (variance between expected and counted stock), surplus, joint purchase, FEFO (first-expired-first-out), som / tyiyn.

**Deliberately absent from the site:** business model or pricing, team section, testimonials.

## Brand Commitments

- Name: **Matrix**, with no required tagline. The brand and logo are created from scratch.
- It must not look AI-generated or templated.
- No references to the film *The Matrix*: no green code rain, no hacker aesthetic.
- Voice is honest and concrete: fictional data is labelled, estimates are shown as calculations, and competitor facts carry sources.

## Evidence on Hand

**Sourced market facts** (use with the stated caveats):
- ~7.8k catering establishments in Kyrgyzstan in 2023 (BusinesStat release of 16 Dec 2024, on RBC): https://marketing.rbc.ru/articles/15406/
- 3,440 venues in Bishkek at the end of 2024, per 2GIS. This is not official statistics: https://24.kg/english/318432_Number_of_catering_outlets_in_Kyrgyzstan_grows_by_over_50_percent_for_year/
- Catering turnover in 2023 above 36 bn som, +26.6% year on year (National Statistical Committee bulletin "Retail trade of the Kyrgyz Republic 2019–2023", p. 3; 2023 data preliminary): https://stat.gov.kg/media/files/6120daab-ec50-4c5d-a644-cf8a29347153.pdf
- Food service wastes 36 kg per capita per year, ~28% of all food waste (UNEP Food Waste Index Report 2024): https://www.unep.org/resources/publication/food-waste-index-report-2024
- Food cost is typically 28–35% of revenue (Toast): https://pos.toasttab.com/blog/on-the-line/restaurant-food-cost-percentage
- 4–10% of purchased food is lost; this is an industry estimate (Nory): https://nory.ai/blog/four-ways-to-reduce-food-waste-in-restaurants/
- Calculated estimate, to be labelled as a calculation: 36 bn × ~30% × 4–10% ≈ 0.4–1.1 bn som lost per year.

**Not on hand:** user interviews (the team must collect at least 5; `src/data/evidence.js` stays empty and its section hidden until real entries exist), customers, pilots, testimonials, real usage numbers. Never fabricate any of these.

## Product Principles

1. **Prove, don't claim.** Every number is sourced, calculated in the open, or computed live from labelled demo data.
2. **The network is the hero.** Every surface leads back to venues rescuing each other's stock.
3. **Show the why.** Each recommendation exposes its inputs and reasoning.
4. **Works at the counter.** Fast, offline-capable, plain language, few clicks.
5. **Honest by default.** Fictional data says so; unverified competitor cells say "not found in public materials".

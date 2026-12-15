---
name: Matrix
description: Till, stock and techcards for Bishkek cafés, with a network that passes surplus to the venues nearby.
colors:
  tile: "#F3F4F1"
  grout: "#E1E3DE"
  surface: "#FFFFFF"
  ink: "#1C1F26"
  ink-2: "#4A4F59"
  ink-3: "#5F646E"
  cobalt: "#1F4FA8"
  cobalt-deep: "#183F87"
  turquoise: "#1E9E9A"
  ochre: "#D9A21B"
  brick: "#B4432D"
  grey: "#8A8F98"
  m1: "#D7DAD3"
  m2: "#CDD1C8"
  m3: "#E2E4DE"
  mark: "#C5C9C0"
typography:
  display:
    fontFamily: "Unbounded, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(40px, 4.2vw, 60px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Unbounded, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(30px, 3vw, 44px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  figure:
    fontFamily: "Unbounded, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Geologica, Segoe UI, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Geologica, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Geologica, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  none: "0px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
  s8: "64px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-deep}"
  button-outline:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  button-hero:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.white}"
    padding: "0 32px"
    height: "64px"
  button-danger:
    backgroundColor: "{colors.brick}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
  window:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  demo-label:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    padding: "2px 8px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "48px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    padding: "16px 24px"
---

# Design System: Matrix

## Overview

**Creative North Star: "The Bishkek Mosaic Panel"**

Matrix draws Bishkek's cafés as one Soviet-modernist mosaic façade. Every venue is a 2×2 block of glazed tesserae on a 15×15 panel, and a surplus deal is drawn as ochre tiles laid one by one from our block to the neighbour's. Everything else is built from the same square tessera: the logo (a 3×3 grid with one brick and one turquoise tile), state chips, bar charts, quantity counts, legends and the route strip. The page itself is the tile wall: tile-white ground ruled by a 48 px grout grid.

The landing page (Persuade) and the demo app (Operate) share the world. The app applies it with restraint: white windows on the tiled ground, glaze only where it carries state. The world rejects the SaaS hero (headline beside a tilted dashboard, gradient glow, row of icon cards), dark neon and glass, and any imagery from the film *The Matrix*.

**Key Characteristics:**
- Square tessera as the only drawing unit; no stock icons.
- Tile-white ground with a 48 px grout grid on every page.
- White windows with a 2 px ink border; square corners everywhere.
- Saturated glaze confined to mosaics, tile graphics, glazed buttons and one cobalt band.
- Unbounded façade lettering over Geologica text with tabular numerals.

## Colors

A pale ceramic ground and ink, with four smalt glazes and a grey that each carry a fixed meaning.

### Primary
- **Cobalt** (#1F4FA8): primary buttons, links, focus outline, the full-width network band, the "rescued" state, saved-money figures. **Cobalt Deep** (#183F87) is the primary hover only.

### Secondary (state glazes)
- **Turquoise** (#1E9E9A): fresh; venues that need the product; used quantity; "yes" verdicts; gains.
- **Ochre** (#D9A21B): expiring soon; the deal route; "partial" verdicts; text selection; the waiting-match outline and count bar border.
- **Brick** (#B4432D): at risk; our venue while surplus is unsold; surplus quantity; losses; errors; danger button; active microphone.
- **Grey** (#8A8F98): written off.

### Neutral
- **Tile** (#F3F4F1): page ground; highlighted rows (chosen partner, reached tier, the Matrix column, the better of two figures).
- **Grout** (#E1E3DE): the 48 px grid lines, mosaic grout, 1 px row dividers, empty tiles, disabled buttons.
- **Surface** (#FFFFFF, token `--surface`): windows, rail, top bar, outline buttons.
- **Ink** (#1C1F26): text, 2 px rules (`--line`), demo label, toast, active rail item. **Ink 2** (#4A4F59) secondary text and "other venue" blocks; **Ink 3** (#5F646E) placeholders, disabled text, slip border.
- **Unglazed tiles** m1 (#D7DAD3), m2 (#CDD1C8), m3 (#E2E4DE): empty mosaic cells, cycled by position. **Mark** (#C5C9C0): unglazed logo tiles and toast question text.

### Named Rules
**The Glaze Containment Rule.** Saturated colour appears only in mosaic panels, tessera graphics (chips, bars, qty tiles, legends, route strip), glazed buttons and the one cobalt band. Header, footer and capability cells stay on tile, white and ink; the network capability leads by size and its route drawing, not by a fill.

**The Glaze Means State Rule.** A glaze is never decoration: turquoise fresh, ochre soon/route, brick risk/ours, cobalt rescued, grey lost. Text never sits on a light glaze; chips pair a glazed tessera with ink text.

### Night theme
The same mosaic after dark, switched by `data-theme="dark"` on `<html>` (`css/tokens.css`). It follows the system setting until the visitor presses the moon tile in the header or top bar; the choice is saved as `matrix.theme`. Only token values change; components never name a colour of their own.

- **Ground:** tile #15171B, grout #20232A, surface #1D2025. Panes sit one step lighter than the ground instead of casting a shadow.
- **Ink:** #E3E4DF text (12.8:1 on surface, kept below pure white against glare), ink 2 #B1B5BC, ink 3 #959AA3. Rules (`--line`) soften to #6B717B, 3:1 on surface, so outlines never outshine the text.
- **Glazes** lift so they still read on dark: cobalt #6E9CF0, turquoise #3DBDB7, ochre #E0AF3E, brick #E27C66, grey #737881. Text on a glazed fill (`--on-glaze`) turns dark #111318; text on an ink fill (`--on-ink`) turns #15171B.
- **The network band** deepens to #1A3366 with #E3E4DF text, so the one large glazed area does not glow.
- **Unglazed tiles:** m1 #2C3037, m2 #343840, m3 #282B31, mark #3B3F47; other-venue blocks #7E838C.
- **The moon tile** is an outline button with a crescent laid from square tesserae; while night is on (`aria-pressed="true"`) the crescent is glazed ochre.

## Typography

**Display Font:** Unbounded (fallback Segoe UI, system-ui), the façade lettering for headlines and big figures.
**Body Font:** Geologica (fallback Segoe UI, system-ui), with tabular numerals set on `body`.

### Hierarchy
- **Display** (700, clamp(40px, 4.2vw, 60px), 1.05, -0.02em): the hero headline only; clamp(34px, 7vw, 52px) at ≤900 px.
- **Headline** (700, clamp(30px, 3vw, 44px), 1.1, -0.015em): section heads. App screen titles are 30px/600, -0.01em.
- **Figure** (Unbounded 600, 28px/1.2): fact figures. Hero result figures (surplus, saved) 30px; estimate clamp(28px, 2.6vw, 38px); deal-step numbers 40px; step figure 32px; KPI values 26px/500.
- **Title** (Geologica 600, 18 to 22px): window, card and step headings (19px in windows and panels, 22px for joint order, AI check and offer cards in Unbounded).
- **Body** (400, 16px/1.5): running text. Hero lead 20px (18px ≤1100, 17px ≤640); section leads 18px; `text-wrap: pretty`.
- **Label** (600, 14px): table heads, chips, field labels, KPI labels. Source links and slips 13px; demo label 12px with 0.02em tracking.

## Layout

- **Ground grid:** 48 px (`--grid`) grout lines, 1 px, across the whole page body.
- **Spacing:** 4 px base, tokens s1 to s8 (4, 8, 12, 16, 24, 32, 48, 64). Sections pad 96 px vertically (64 px on phones).
- **Container:** 1440 px max, side padding 48 px, 32 px ≤1100, 16 px ≤640.
- **Hero:** 600 px copy column and a mosaic stage `min(700px, max(440px, 100svh − 216px))`; header 96 px. Under a 600 px container width the offer window drops below the mosaic.
- **Landing breakpoints:** 1200 (deal steps become rows; problem, AI check and joint order go single-column; causes 2-up), 1100 (tighter padding; hero 1fr/1fr; capabilities 2-up), 900 (hero stacks; nav wraps to its own row; footer single-column), 640 (phone: single columns, full-width hero buttons, side-scrolling nav, mosaic gap 2 px, table reflow).
- **App breakpoints:** 1200 (split layouts stack), 960 (rail becomes a scrolling strip above the top bar), 640 (KPIs stack, command field full width). App shell: 232 px rail, screen max 1240 px.

## Elevation & Depth

Flat. No drop shadows; depth comes from the 2 px ink border of a window against the tiled ground. `box-shadow` appears only as an inset hairline that draws an outline on a tessera.

**Shadow Vocabulary:**
- `inset 0 0 0 1.5px <glaze>`: ghost (forecast) tiles in tile bars and legends.
- `inset 0 0 0 2px <glaze>`: range tiles in share-tiles; the "not found" verdict tile (grey).
- `inset -1px 0 0 var(--grout)`: the sticky first column of the compare table on phones.

## Shapes

Square corners only (`border-radius: 0` on buttons and inputs, nowhere rounded). Borders are 2 px ink (`--rule`) for windows, inputs, steppers, dish tiles and heavy dividers; 1 px grout for row dividers. Every graphic is a grid of squares: 7 to 20 px tesserae with 2 to 5 px gaps.

## Components

- **Window.** White pane, 2 px ink border. Hosts the offer window, facts, estimate, deal steps, joint order, AI check, tables, demo preview and every app panel. The estimate is a white window labelled "Our estimate of the loss", with its formula and a note.
- **Buttons.** Solid glazed tiles. Primary cobalt → cobalt-deep on hover; outline white with ink border → inverts to ink; quiet ink-2 → grout fill; danger brick → #96361F. 48 px tall (small 40 px, hero 64 px, 56 px on phones), 160 ms colour transition. Disabled: grout fill, ink-3 text. Focus: 3 px cobalt outline, 2 px offset.
- **State chip.** 12 px glazed tessera + 14px/600 ink text; variants fresh, soon, risk, rescued, lost.
- **Demo label.** Ink block, white 12px/600 text "Demo data", pinned top-right of the hero mosaic and on app screens.
- **Tile bars.** One column of 7 px tiles per day (10 px in the AI chart); forecast days are ghost tiles after an 8 px gap.
- **Qty tiles / share tiles / pool / cause bar.** One tessera per unit: qty tiles 18 px (12 px in windows), turquoise used, brick surplus; share tiles 12 px, solid share plus outlined range; pool 14 px cobalt (me) and turquoise (them).
- **Mosaic.** 15×15 grid of `1fr` cells on grout, gap 4 px (5 px hero, 3 px app panel, 2 px phone). Venues are 2×2 blocks: brick ours (cobalt once rescued), turquoise partner, ink-2 other; route in ochre.
- **Ranking.** Ordered list of venues with score, 1 px grout dividers; the chosen row on tile, 600 weight.
- **Slip.** The anonymous offer as a 13px definition list in a 1 px ink-3 frame; the seller shows as hidden.
- **Route strip.** One row of 16 px tesserae: 2 brick, 6 ochre, 2 turquoise (20 px in the network capability cell).
- **Numbered list.** 40 px white square with 2 px ink border holding an Unbounded counter, text indented 56 px.
- **Tables.** Full width, 12×16 px cells, 2 px ink under the head, 1 px grout rows, `.num` right-aligned. On phones the algorithms table reflows to label/value blocks (`data-label`), and the compare table scrolls sideways with a sticky first column.
- **Capability panel.** Cells divided by 2 px ink gaps (ink background, white cells); the network cell spans two rows with the route strip and a 28px title.
- **Network band.** Full-width cobalt, white headings, #DCE4F5 lead; five numbered white deal-step windows and the joint-order window.
- **App chrome.** White rail with ink active item; sticky white top bar with the command field (input + mic tile; mic brick when listening); ink toast bottom-right.

### Motion
- **Hero route run.** Ochre path tiles glaze in with `tile-glaze` (320 ms, scale 0.6→1, `cubic-bezier(0.16, 1, 0.3, 1)`), each 60 ms after the previous; the saved-som counter counts up over the same duration, then the deal confirms.
- **Reduced motion.** The hero skips straight to the confirmed state; globally all animations and transitions collapse to 1 ms.
- Toast: 200 ms fade and 8 px rise.

## Do's and Don'ts

### Do:
- **Do** draw every chart, count, legend and marker from square tesserae on the grout grid.
- **Do** join every number to its unit with a no-break space (`formatSom`, `formatQty`).
- **Do** mark demo figures with the ink "Demo data" label.
- **Do** label estimates as calculations and show the formula next to the result.
- **Do** keep saturated glaze inside mosaics, tile graphics, glazed buttons and the one cobalt band.

### Don't:
- **Don't** round corners, add drop shadows or use decorative gradients (the grout grid's hard 1 px `linear-gradient` stops and inset hairline outlines are the only exceptions).
- **Don't** use stock icons or glyph icons; draw with tesserae.
- **Don't** set text on a light glaze; pair a glazed tessera with ink text.
- **Don't** fill header, footer or capability cells with glaze.
- **Don't** use green code rain, hacker styling or anything from the film *The Matrix*.

### Known deferred items
- `--m3` (#E2E4DE) is nearly the grout colour (#E1E3DE), so every third unglazed mosaic cell reads as a stripe.
- The "36 bn som" problem row has no tile drawing, unlike the other three facts.

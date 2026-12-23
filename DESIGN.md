---
name: Halyard
description: A patch sheet that lifts off the page into a working modular synthesizer.
colors:
  pad-white: "#eceff0"
  pad-white-2: "#e1e6e9"
  pad-white-3: "#d3dbe0"
  non-photo-blue: "#8ab8dd"
  non-photo-blue-soft: "rgb(138 184 221 / 0.32)"
  print-ink: "#2f6a9a"
  pen-ink: "#15171c"
  pen-ink-2: "#4a515b"
  on-ink: "#eceff0"
  audio-red: "#e5372a"
  audio-red-ink: "#c22a1e"
  cv-yellow: "#f5c400"
  gate-blue: "#1f4fd6"
  marker-ink: "#15171c"
  night-paper: "#12161b"
  night-paper-2: "#192028"
  night-paper-3: "#232c36"
  night-print: "#36597a"
  night-print-soft: "rgb(80 130 180 / 0.22)"
  night-print-ink: "#8ab8dd"
  night-ink: "#e8ecee"
  night-ink-2: "#a3acb6"
  night-red: "#ff5a47"
  night-red-ink: "#ff7b6c"
  night-blue: "#7d97ff"
  night-on-ink: "#12161b"
typography:
  display:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(48px, 6vw, 88px)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 118"
  display-hero:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(44px, 4.3vw, 68px)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 118"
  headline:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(36px, 4.2vw, 60px)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 118"
  title:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 750
    lineHeight: 1.15
    fontVariation: "'wdth' 110"
  body:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
    fontVariation: "'wdth' 100"
  lede:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.55
  button:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    fontVariation: "'wdth' 108"
  legend:
    fontFamily: "'B612 Mono', ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    letterSpacing: "0.02em"
    fontFeature: "tnum"
rounded:
  none: "0px"
  round: "50%"
spacing:
  hp: "12px"
  s1: "12px"
  s2: "24px"
  s3: "36px"
  s4: "48px"
  s6: "72px"
  s8: "96px"
  s12: "144px"
components:
  button-primary:
    backgroundColor: "{colors.pen-ink}"
    textColor: "{colors.on-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.pen-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.pad-white-2}"
  button-disabled:
    backgroundColor: "{colors.pad-white-3}"
    textColor: "{colors.pen-ink-2}"
  button-sm:
    padding: "0 12px"
    height: "36px"
  icon-button:
    backgroundColor: "transparent"
    rounded: "{rounded.none}"
    size: "36px"
  input:
    backgroundColor: "{colors.pad-white}"
    textColor: "{colors.pen-ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "48px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.pen-ink}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "36px"
  chip-selected:
    backgroundColor: "{colors.pen-ink}"
    textColor: "{colors.on-ink}"
  titleblock:
    backgroundColor: "{colors.pad-white}"
    textColor: "{colors.print-ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  marker-label:
    backgroundColor: "{colors.cv-yellow}"
    textColor: "{colors.marker-ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  nav:
    backgroundColor: "{colors.pad-white}"
    textColor: "{colors.pen-ink}"
    height: "64px"
---

# Design System: Halyard

## Overview

**Creative North Star: "The Patch Sheet"**

Halyard is drawn on the printed pad musicians use to notate patches: a cool pad-white sheet with a non-photo-blue grid and outlines, and everything that matters inked over it in one pen weight with flat, unshaded fills. The sheet lifts into a working instrument (a WebGL case on the home page, SVG faceplates, knobs and a rack elsewhere), but it never stops being a drawing. Depth comes from the drawing turning into an object, not from glossy rendering.

Colour is notation, not decoration. Three marker inks carry signal meaning (red audio, yellow CV, blue gate/clock), and everything else is pen ink on paper or printed blue. Type is Archivo on its width axis: expanded and heavy for display, normal width for reading, with B612 Mono kept for the things a technician writes on a sheet (legends, fields, measurements). Layout snaps to whole HP units (1 HP = 12px), the Eurorack module-width unit, so the page and the instruments share one ruler.

Controls show their state on their face: idle, patched, sounding, fault. State changes swap ink rather than animating. The one authored motion is the sheet-to-instrument lift on load.

**Key Characteristics:**
- Cool pad-white ground, printed non-photo-blue grid at 1 HP with a heavier line every 4 HP.
- One pen line weight (1.5px) for borders, rules, outlines, ticks and SVG strokes.
- Sharp rectangles everywhere; only jacks, knobs and LEDs are round.
- Three signal inks with fixed meanings; UI chrome is pen ink.
- Archivo Variable on its width axis (display at wdth 110 to 118, heavy); B612 Mono only for legends, fields and measurements.
- Light table (light) is the default; Night desk (dark) and Auto are opt-in from the footer.

## Colors

Paper, printed blue and pen ink do the work; three marker inks carry signal meaning and nothing else.

### Primary
- **Pen Ink** (pen-ink): text, every 1.5px line, the primary button fill, selected chips, the nav count badge and level-ruler ticks that are lit. In Night desk it becomes the off-white night-ink.

### Secondary
- **Non-Photo Blue** (non-photo-blue, non-photo-blue-soft): the printed layer. It covers grid lines, title-block borders, spec-table dividers, unlit ruler and knob ticks, and faceplate guide rules. It frames content and never carries content.
- **Print Ink** (print-ink): text set in the printed layer (title-block labels) and a knob's dial outline while it is dragged.

### Tertiary (signal inks)
- **Audio Red** (audio-red): audio cables, the sounding state (readout chip, lit sequencer LEDs, hot ruler ticks), the red centre of the wordmark jack, the over-capacity rack outline, and the fault ring on 3D jacks.
- **Audio Red Ink** (audio-red-ink): the text-safe red for form errors, invalid-field borders and fault notes.
- **CV Yellow** (cv-yellow): CV cables and the highlighter marker: the anchored hint label, build notices, the readout fault chip and text selection. Text on yellow is always marker-ink, in both themes.
- **Gate Blue** (gate-blue): gate/clock cables and the "you can act here" layer: the focus ring, valid drop and jack targets, the active part on a faceplate, and the active gate step.

### Neutral
- **Pad White** (pad-white): page ground and input fill.
- **Pad White 2** (pad-white-2): faceplate fill, ghost-button and icon-button hover.
- **Pad White 3** (pad-white-3): rack interior and disabled buttons.
- **Pen Ink 2** (pen-ink-2): secondary text, hints, input and chip borders at rest, knob labels.
- **On Ink** (on-ink): text on pen-ink fills.

### Night desk
The night-* tokens swap one for one with the light set under `[data-theme='dark']`, and under the OS dark preference only when the user chose Auto. Yellow and marker-ink do not change.

### Named Rules
**The Three Inks Rule.** Red, yellow and blue are signal inks, each with a fixed meaning. Don't use them to decorate. Any new use has to fit an existing meaning: red for audio and sounding, yellow for CV and marker notes, blue for gate/clock and actionable targets.

**The Fixed Marker Rule.** Yellow is the same in both themes, so anything written on yellow uses marker-ink (#15171c), never the theme's ink.

**The Multiply Rule.** Where 2D cables cross in notation diagrams, the inks multiply (screen in Night desk). 3D cables stay opaque with an ink outline (a cited adaptation), because blending would make the tubes translucent and lose the one-weight outline.

## Typography

**Display Font:** Archivo Variable, on the wdth axis (with Archivo, system-ui)
**Body Font:** Archivo Variable at wdth 100
**Label/Mono Font:** B612 Mono (400 and 700)

**Character:** One family stretched to two voices. The expanded heavy cut reads like a stencilled panel name. The normal width reads like plain manual prose. B612 Mono, a cockpit-legibility face, is the technician's hand on the sheet.

### Hierarchy
- **Display** (800, clamp(48px, 6vw, 88px), 1.02, wdth 118): page titles on inner pages.
- **Display Hero** (800, clamp(44px, 4.3vw, 68px), 0.98, wdth 118): the home headline over the WebGL sheet, max 9.5ch.
- **Headline** (800, clamp(36px, 4.2vw, 60px), wdth 118): home section heads, max 14ch.
- **Title** (750, 18 to 20px, wdth 110 where display-family): module names, case options, line items.
- **Panel Name** (800, 18px, uppercase, wdth 116): module names printed on faceplates in the patch lab. Faceplates only.
- **Body** (400, 17px, 1.55, wdth 100): running text. Ledes are 19px, max 40 to 54ch.
- **Legend** (B612 Mono 400, 11 to 13px, 0.02em, tabular numerals): jack and knob legends, HP/price/spec values, title-block fields, readout states, marker labels.

### Named Rules
**The Mono-Is-Measurement Rule.** B612 Mono only sets legends, field values and measurements. It never sets headings, body copy, or labels above headings.

**The Width-Axis Rule.** Hierarchy comes from wdth and weight together. Display sits at wdth 110 to 118 and 750 to 800. Buttons sit at wdth 108 and 650. Reading text stays at wdth 100.

## Layout

Every layout dimension is a whole number of HP (1 HP = 12px): s1 12, s2 24, s3 36, s4 48, s6 72, s8 96, s12 144. Controls are 3 HP (small buttons, chips, icon buttons) or 4 HP (buttons, inputs) tall. The nav is 64px and sticky. Content sits in a 1416px max-width wrap with 4 HP side padding, dropping to 16px at 767px and below.

The home first viewport is a full-bleed WebGL sheet. Copy pins bottom-left and the signal readout bottom-right, both 6 HP above the bottom edge and aligned to the wrap's inner edge. Inner pages open with a title block: a display h1 and lede on the left and a printed-blue definition table (96px label column) on the right. The grid below has an 8 HP top and a 4 HP bottom with a pen rule, and collapses to one column at 900px. The footer is three columns (brand, links, theme switch) and collapses at 900px.

The working breakpoints are 767px (gutters) and 900px (two-column to one). The mobile nav switches at 720px.

**The Whole-HP Rule.** Layout spacing, control heights and grid pitch are multiples of 12px. If a value doesn't divide by 12, it is either a 1.5px line or internal type padding.

## Elevation & Depth

The 2D system is flat. Surfaces are paper tones separated by 1.5px pen or printed-blue lines, never by shadow. The real depth is literal: the home case is a WebGL object that tilts and extrudes from a top-down print over 1.8s, and reduced motion starts at the final pose. In 2D, "raised" means a different paper tone (pad-white-2 for faceplates, pad-white-3 for the rack interior). Selection is shown with inset line rings (`inset 0 0 0 1.5px`) in blue or ink, which are lines and not shadows.

Over the WebGL sheet, the hero lede sits on a paper mat (82% paper with an 8px spread of the same colour) to stay legible. It is a mat, not a lift.

### Named Rules
**The Drawn-Not-Lit Rule.** Don't use gradients, glows or soft drop shadows on 2D surfaces. If something needs separation, draw a line or change the paper tone.

## Shapes

Rectangles are sharp (0 radius) everywhere: buttons, inputs, chips, cards, panels, the title block, marker labels. Circles are kept for things that are round on real hardware: jacks (including the wordmark jack), knob dials and LEDs. Cables are round-capped strokes in 2D and tubes in 3D. Faceplates keep their oval mounting holes. Select arrows are drawn with gradients rather than icon glyphs. Segmented groups (the theme switch) butt their borders together, dropping the left border of each following chip, so the line stays single.

**The One-Weight Rule.** Every pen line is 1.5px: borders, rules, underline thickness, ruler ticks, knob strokes, SVG faceplates (non-scaling stroke) and the 3D faceplate textures (scaled to match). The only other weights are the 2px focus outline and the printed grid's 1px minor lines.

## Components

### Buttons
Rectangular, inked and blunt, like a printed panel switch.
- **Shape:** sharp (0), 1.5px pen border, 4 HP tall, 2 HP side padding.
- **Primary:** pen-ink fill, on-ink text, Archivo 650 at wdth 108.
- **Hover / Focus:** fill mixes 20% toward paper over 160ms. Pressing nudges it down 1px. Focus is a 2px gate-blue outline offset 3px.
- **Ghost:** transparent with a pen border, and a pad-white-2 fill on hover. Small is 3 HP tall with 1 HP padding. Disabled is pad-white-3 with pen-ink-2 text.
- **Icon button:** a 3 HP square with a pen border and Phosphor icons at 20px.

### Chips
- **Style:** transparent, 1.5px pen-ink-2 border, 3 HP tall, 15px Archivo.
- **State:** the border goes to pen ink on hover. Pressed or checked is a pen-ink fill with on-ink text. Used for filters, waveform choice and the theme radiogroup.

### Cards / Containers
- **Corner Style:** sharp.
- **Background:** paper or a paper tone. Faceplates use pad-white-2 and the rack pad-white-3.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1.5px pen ink for objects, 1.5px non-photo blue for printed tables.
- **Internal Padding:** HP steps (2 HP typical).

### Inputs / Fields
- **Style:** pad-white fill, 1.5px pen-ink-2 border, sharp, 4 HP tall, 16px text. The label is 600 at 15px and hints are 14px pen-ink-2.
- **Focus:** the border and a 2px outline both turn gate blue.
- **Error / Disabled:** the border goes to audio-red-ink and the error text is audio-red-ink 600. The form error summary uses a red-ink line box.

### Navigation
- **Style:** a sticky 64px pad-white bar over a pen rule, with the wordmark (a jack glyph plus HALYARD in display) on the left and links at 560 weight on the right.
- **States:** a 1.5px pen underline grows from the left (220ms) on hover and on the active page. The Order link carries a mono count badge: pen-ink fill, or outlined in ink-2 when empty.
- **Mobile:** at 720px and below, links collapse to an icon button that opens a full-height gridded sheet with 44px display links.

### Title Block (signature)
The sheet's corner title block, reused as the inner-page header table. It has a printed-blue 1.5px frame, B612 Mono 13px, uppercase print-ink labels in a 96px column and pen-ink tabular values.

### Marker Label (signature)
A yellow highlighter note anchored to a point by a 1.5px pen leader, with marker-ink mono text and a pen border. It is used for the "patch the last cable" prompt. Build notices use the same material.

### Knob and Level Ruler (signature)
The knob is a pen-drawn circle with an inner ring and pointer, plus 11 ticks across 270°. Ticks inside the value are pen ink and the rest printed blue. It turns by vertical drag, arrows or Page keys, and double-click resets it. The value is in mono below. The level ruler is a row of 24 1.5px ticks, with every 4th tick a major: printed blue at rest, ink when lit, red in the top four. A damped follower drives it.

## Do's and Don'ts

### Do:
- **Do** snap spacing and control heights to whole HP (12px steps: 12, 24, 36, 48, 72, 96, 144).
- **Do** draw every border, rule and stroke at 1.5px (`--line`).
- **Do** keep rectangles sharp and save the circle for jacks, knobs and LEDs.
- **Do** use red only for audio and sounding/fault, yellow for CV and marker notes, and blue for gate/clock and actionable targets or focus.
- **Do** set text on yellow in marker-ink (#15171c) in both themes.
- **Do** show control state by swapping ink (idle, patched, sounding, fault), not by animating.
- **Do** set display type in Archivo at wdth 110 to 118 and weight 750 to 800, and legends and measurements in B612 Mono.

### Don't:
- **Don't** add soft drop shadows, glows or gradients to 2D surfaces. Separate with a line or a paper tone.
- **Don't** introduce a second line weight (other than the 2px focus outline and the printed grid's 1px minor lines).
- **Don't** use the signal inks as decoration or brand accents.
- **Don't** set headings, body copy, or labels above headings in B612 Mono.
- **Don't** default to Night desk. Light table is the default whatever the OS setting, and dark is opt-in.

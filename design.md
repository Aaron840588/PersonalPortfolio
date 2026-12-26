# Design

The current design of the site. Read this before changing a page, and amend it on purpose. The values live in [globals.css](src/app/globals.css).

## Direction

Dark and technical, with one idea running through it: people, process and the systems between them. A laptop comes apart into those three layers, and every other picture on the page carries a fact. Copy presents Aaron as an Information Systems graduate for IT operations, support, systems analysis and QA/UAT, not as a software engineer.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `night`, `night-2`, `panel` | `#070a12`, `#0c111d`, `#111828` | Page and raised surfaces |
| `line`, `line-2` | `#1e2740`, `#2b3656` | Rules and button outlines |
| `ink`, `ink-2`, `mute` | `#e9edf6`, `#b9c1d4`, `#8792ab` | Headings, body, supporting text |
| `spark` | `#ffb35c` | The one accent: the last headline line, focus, status and the light trails |
| `signal`, `signal-deep` | `#8ab4ff`, `#3d6bff` | Hover and small technical marks |

Body text keeps a contrast of at least 4.5:1. Status always comes with words.

## Type

- **Bricolage Grotesque** for headings, tight and close-set.
- **Hanken Grotesk** for everything else, from 17 px.
- No small labels above headings, no gradient text, no all-caps sections.

## Layout

- One centred column up to 78rem.
- A section's first details sit beside its object, and a project's links beside its introduction.
- Phones get one column. The laptop takes almost all the height the headline, text and both buttons leave free, and never pushes them off the first screen.
- A phone held sideways shows the copy on the left and the laptop on the right.
- The initials appear only in the menu's logo.

## Motion

- In the hero, the scroll moves one clock. The camera, the parts and the captions all follow it, so the captions stay in order with their layers. On a hard flick, a part may arrive a moment after its caption. The clock has a top speed, so nothing leaps.
- A raised part stands clear of the place it came from, and that place goes dark.
- Parts open once the whole object is in view, are out around the middle of it, and arrive together with their caption. A faster scroll makes them set off sooner.
- Every object stands on lit ground with its own soft shadow, and the shadow spreads as the object lifts.
- Warm light is for metal edges. Foam, cloth and paper stay neutral.
- The open laptop stays whole inside its picture, also in a 1280 × 720 window.
- The laptop's parts have a top speed, however fast the scroll. On a fast scroll, section objects set off sooner.
- Parts gather speed, glide and settle about 2% past their place. No bounce.
- The hero stops drawing when nothing moves. Setup runs in small steps, behind a still picture.
- Reduced motion, no WebGL 2 or no JavaScript: stills stay in place and every fact is still in the text.

## Touch and keyboard

- Every link and button has at least 44 px to tap.
- Focus is a 2 px amber ring. A skip link leads to the main content.

## Pictures

- Models come from the Blender scripts in [tools](tools). Screenshots are real, reviewed and show fictional records only.
- Avoid gradients as decoration, glass effects, card grids, skill pills and charts without a source.

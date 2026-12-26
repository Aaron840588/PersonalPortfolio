# Release notes

The live site is [aarontagapan.vercel.app](https://aarontagapan.vercel.app/). Newest first.

## December 27, 2026 · Shorter scroll and richer materials

- The opening scroll is about 16% shorter, and the laptop no longer drifts on after you scroll back.
- On phones, there is a clear gap between the laptop and the text below it.
- On a fast scroll, the laptop's parts glide to their places instead of jumping there.
- The server, clipboard and headset start to open before they come into view on a fast scroll, so they are normally open by the middle of the screen.
- On slow devices, the story keeps real time and the captions no longer lag behind.
- The dashboard, keys, fans and battery sit further apart, and the laptop stays whole on low screens such as 1280 × 720.
- After the zoom through the laptop's screen, a link leads straight to H+H Hub.
- Metal shows clearer brushed lines and warmer edges. Foam, cloth and paper stay neutral, and shadows are sharper near the ground.
- Scrolling is lighter: nothing in 3D is redrawn during the zoom, and on larger screens the Skills cables and internship sheets are easier to draw.
- The loading stills, the README picture and the link preview match the new look.

## December 26, 2026 · A clearer 3D story

- The laptop starts to come apart while its back is turned, instead of showing a blank lid.
- The raised dashboard and keys stand clear of the parts below them.
- Captions, camera and parts follow one clock, so a caption no longer changes before its layer.
- The laptop and the section objects stand on lit ground with soft shadows.
- New details: hinge collars, lid seams, air vents, port contacts, page tabs and headset wiring.
- Project links sit beside each introduction, and the internship and contact details beside their objects.
- A phone held sideways shows every object whole.

## December 26, 2026 · Menu, links and résumé tab

- The menu marks only the section on screen, and nothing at the top of the page or in the footer.
- Links to Experience and Skills land in the right place while the project pictures are still loading.
- A click on the logo, or the Back button, ends a scroll that is still under way.
- The résumé PDF shows its name in the browser tab instead of "(anonymous)". Its content is the same.

## December 26, 2026 · New demo repositories

- The project pages link to the new public repositories for the [H+H Hub](https://github.com/Aaron840588/food-operations-demo) and [Pet-Care](https://github.com/Aaron840588/pet-care-demo) demos ([#34](https://github.com/Aaron840588/PersonalPortfolio/pull/34), [#35](https://github.com/Aaron840588/PersonalPortfolio/pull/35)).
- The project notes and their wording are up to date ([#33](https://github.com/Aaron840588/PersonalPortfolio/pull/33)).

## December 25, 2026 · Both demos updated

- The project pages say that both apps were built for real clients. The clients are not named, and the demos use fictional records.
- The H+H pages, the pictures and the laptop's screen show demo version 2.9.2, with a new close-up of its Books of Accounts.
- The Pet-Care pages show the updated demo's week by client, today's visits, client list and invoice on a phone ([#30](https://github.com/Aaron840588/PersonalPortfolio/pull/30), [#31](https://github.com/Aaron840588/PersonalPortfolio/pull/31), [#32](https://github.com/Aaron840588/PersonalPortfolio/pull/32)).

## December 25, 2026 · Pictures of the fixed demos

- The H+H pages, the pictures and the laptop's screen show the demo's current figures, with a food cost of ₱79 and one unpaid store shipment.
- The Pet-Care client picture says Total Booked, the demo's corrected label.

## December 24, 2026 · Phones, pacing and project pages

- The laptop fills the space above the headline on phones, even with the browser's own bars on screen. A phone held sideways shows the copy and the laptop side by side, and every link has at least 44 px to tap ([#27](https://github.com/Aaron840588/PersonalPortfolio/pull/27)).
- Pop-outs arrive when their captions do, and the section objects are open around the middle of the screen, also when scrolling faster. The laptop travels to each pose, so one flick of the wheel no longer makes it leap ([#25](https://github.com/Aaron840588/PersonalPortfolio/pull/25), [#26](https://github.com/Aaron840588/PersonalPortfolio/pull/26)).
- The project pages open with the real dashboard and follow one sample record through each system, with a closer look at each screen ([#22](https://github.com/Aaron840588/PersonalPortfolio/pull/22), [#24](https://github.com/Aaron840588/PersonalPortfolio/pull/24)).
- The lower half shows paperwork beside the internship, a patch panel from skills to where they were used, and a timeline ([#20](https://github.com/Aaron840588/PersonalPortfolio/pull/20), [#21](https://github.com/Aaron840588/PersonalPortfolio/pull/21)).
- The page scrolls through the laptop's screen into the selected work, and all four models have new lighting and more detail ([#19](https://github.com/Aaron840588/PersonalPortfolio/pull/19), [#25](https://github.com/Aaron840588/PersonalPortfolio/pull/25)).

## December 23, 2026 · New models

- A laptop in ten parts replaces the floating plates, and a server, clipboard and headset introduce the sections. All are built with Blender scripts in this repository ([#14](https://github.com/Aaron840588/PersonalPortfolio/pull/14), [#15](https://github.com/Aaron840588/PersonalPortfolio/pull/15), [#16](https://github.com/Aaron840588/PersonalPortfolio/pull/16)).
- The laptop turns from the exact scroll position, and loading stays out of the way of the first scroll ([#17](https://github.com/Aaron840588/PersonalPortfolio/pull/17), [#18](https://github.com/Aaron840588/PersonalPortfolio/pull/18)).
- The résumé page and the project screenshots were refreshed ([#12](https://github.com/Aaron840588/PersonalPortfolio/pull/12)).

## December 17, 2026 · Interactive portfolio

[PR #10](https://github.com/Aaron840588/PersonalPortfolio/pull/10)

- The Blender device separates into people, process, and systems layers as the visitor scrolls. The phone sequence is shorter.
- The amber trails follow motion traced from Google Flow. The browser draws SVG strokes with a consistent width at different screen sizes.
- Small labels are easier to read, buttons keep their text on one line, and the social preview fits within its 1200 × 630 image.
- Reduced-motion visitors get a still device and ribbon. The [archived report](docs/archive/VALIDATION_2026-07-to-12-17.md) covers the production checks and browser limits.

## October 27, 2026 · Portfolio refresh

New ivory/green editorial composition, larger hero typography, real project previews, native project selection and brief entrance/scroll motion. Preserve reduced-motion and JavaScript-disabled reading. Update the H+H link and copy to the restored original interface with isolated fictional data.

Update to Next 16.4.3, React 19.3.1 and the current compatible TypeScript/lint/browser-test toolchain; CI uses Node 24. See [the design research](docs/archive/DESIGN_RESEARCH_2026-10-27.md) for dated repository research, license boundaries and stack decisions. Browser and deployed-asset checks are required before release sign-off.

## October 22, 2026 · Public release

Interactive project-workflow hero, concise introduction, project jump navigation, restrained motion and accessible fallbacks. Phone-free résumé, corrected project claims and H+H maintenance status. Validation: 34 browser checks, lint, types and production build passed.

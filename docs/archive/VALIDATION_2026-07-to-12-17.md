# December 17, 2026 · Interactive portfolio

[Production revision 2d94fe4](https://github.com/Aaron840588/PersonalPortfolio/commit/2d94fe4079ebbb63a2a5618a9c7e9b17b96bca8a) · [PR #10 checks](https://github.com/Aaron840588/PersonalPortfolio/pull/10/checks)

- All 38 local desktop and mobile Chromium checks passed, including axe scans. The final GitHub verification passed after serializing browser workers and waiting for the device to render before checking its position.
- The home page, both case studies, and résumé showed no horizontal overflow at 320, 390, 768, 1280, 1920, and 2560 CSS pixels. The social preview was checked at 1200 × 630.
- Vercel served the merged revision at [aarontagapan.vercel.app](https://aarontagapan.vercel.app/). The live homepage returned HTTP 200. Chromium confirmed the device canvas loaded and the amber trail changed on scroll and returned to its initial path at the top.

These checks used Chromium with emulated viewports. Physical phones, Safari, Firefox, and social network caches remain unverified. Automated tests do not certify accessibility compliance.

---

# Historical validation — October 27, 2026

Latest implementation: Next.js 16.4.3, React 19.3.1 and TypeScript 6.0.3; ivory/green editorial hero with real project previews; phone-free public résumé. Lint, TypeScript, production build and all 34 desktop/mobile Chromium tests passed in [GitHub CI](https://github.com/Aaron840588/PersonalPortfolio/actions/runs/40436861342). Checks include four-page accessibility, six viewport widths (320–2560px), links/images/PDF, headers, keyboard interaction, workflow switching without layout shifts, reduced motion and JavaScript-disabled operation. CI screenshots were reviewed. Production URLs must be checked after publishing. Safari, Firefox and physical-device flows were not tested in this run.

See `RELEASE_NOTES.md` and `DESIGN_RESEARCH_2026-10-27.md` for the publication scope. The refreshed lockfile reports zero npm vulnerabilities, including development dependencies.

See [EMPLOYER_REVIEW.md](EMPLOYER_REVIEW.md) for the October 20, 2026 review and current limitations. The report below is historical and does not establish current deployment health.

---

# Portfolio validation report

Validated **July 17, 2026 (Asia/Manila)**.

## Outcome

The portfolio passes production build, strict TypeScript, ESLint, dependency
audit, route health, responsive browser, image, landmark, heading, overflow,
clipping, contrast, and Hallmark's 58-gate slop test.

The 1440p audit identified and corrected three issues:

1. A 1312px shell left excessive dead space on true 2560×1440 displays.
2. Body, supporting, and metadata text remained at 16px, 14px, and 12px.
3. The first project screenshot could become LCP without being preloaded.

The final shell is 1536px, body text is 17px, supporting text is 15px,
metadata is 13px, muted text is darker, and deterministic LCP images preload.

## Engineering changes

- Removed the client-side motion provider, scroll listener, static reveal
  wrapper, `motion`, and unused `lucide-react` dependency.
- Removed the first-paint fade so text is fully opaque immediately.
- Capped responsive image `sizes` on large displays to avoid oversized image
  requests.
- Updated React and React DOM from 19.2.4 to 19.2.7.
- Kept Next.js at the current installed 16.2.10 release.
- Left major upgrades to ESLint 10, TypeScript 7, and Node type definitions 26
  out of scope because they require migration work.

## Hallmark final pass

- Result: **58 / 58 gates passed** for the editorial genre.
- The homepage, case studies, and résumé use three distinct macrostructures:
  Split Studio, Workbench, and Long Document.
- The Atelier palette, typography, spacing, motion, and layering remain locked
  in named tokens.
- The mono outlier is limited to no more than two roles per page; screenshot
  captions use the body face.
- Link underline offset is fixed at 2px, matching the decorative-text gate.
- Standalone Open Graph and app-icon routes consume one named image-response
  token module instead of declaring local palette and font values.

## Automated checks

| Check | Result |
| --- | --- |
| `npx.cmd next typegen` | Passed |
| `npx.cmd tsc --noEmit` | Passed |
| `npm.cmd run lint` | Passed |
| `npm.cmd audit --omit=dev` | Passed — 0 vulnerabilities |
| `npm.cmd run build` | Passed — 11 static pages generated |
| `git diff --check` | Passed |

## Production HTTP checks

All returned HTTP 200 with the expected content type:

- `/`
- `/work/hh-hub`
- `/work/pet-care-crm`
- `/resume`
- `/resume/Aaron_Tagapan_Resume.pdf`
- `/sitemap.xml`
- `/robots.txt`
- `/opengraph-image`
- `/icon`
- `/apple-icon`

## Browser matrix

Every main route was checked at 320, 375, 414, 768, 1280, 2048, and 2560 CSS
pixels: 28 route/viewport combinations.

- No horizontal overflow.
- No clipped headings, paragraphs, labels, or actions.
- No off-screen controls.
- No broken loaded images.
- Exactly one H1 and one main landmark per route.
- Three guided-tour frames on each case study.
- One PDF object on the résumé route.
- The homepage preloads its first project image; each case study preloads its
  first tour image.
- A fresh runtime console check returned no warnings or errors after the LCP fix.
- At 1280×800, the headline, context, and primary action all remain above the
  fold.

The true 2560px viewport uses a 1536px shell with about 505px of outer space per
side after the browser scrollbar. A common Windows 125%-scaled 1440p setup is
represented by a 2048px CSS viewport and uses about 248px per side. Both are
intentional and readable.

## Contrast

Calculated WCAG contrast ratios for the final OKLCH tokens:

| Pair | Ratio |
| --- | ---: |
| Paper / ink | 15.34:1 |
| Paper / secondary ink | 11.02:1 |
| Paper / muted text | 8.01:1 |
| Oxblood / action text | 9.33:1 |
| Focus / paper | 6.47:1 |

Primary-action focus uses a paper inner outline plus the focus color, preserving
contrast against the oxblood fill.

## Accessibility and content boundaries

- Heading order on the homepage is sequential from H1 through H4.
- Skip link points to the unique `#main-content` target.
- Real screenshot dimensions and descriptive alternatives are present.
- Coarse-pointer actions use the 46px control target.
- Reduced motion disables smooth scrolling and collapses transition duration.
- H+H remains marked under maintenance with no live-demo action.
- Pet-Care CRM remains labeled as a synthetic, resettable public demo.
- No private source, credentials, production customer information, or unsupported
  outcome claims were added.

## External actions

The validated changes are published through GitHub `main` and the linked Vercel
production project at <https://aarontagapan.vercel.app/>.

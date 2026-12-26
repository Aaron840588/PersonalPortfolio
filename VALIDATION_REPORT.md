# Test results

Checked **December 27, 2026** on the production build. Earlier reports are in the [archive](docs/archive/VALIDATION_2026-07-to-12-17.md).

## Results

| Check | Result |
| --- | --- |
| Browser tests, desktop and mobile Chromium | 94 passed, 6 skipped because they run on one screen type only |
| Lint, type checking, production build | Passed |
| `npm audit`, development packages included | 0 vulnerabilities |
| Accessibility scans with axe-core, every page | No violations |

GitHub Actions repeats these [checks](https://github.com/Aaron840588/PersonalPortfolio/actions/workflows/quality.yml) on every pull request and on `main`.

## What the tests cover

- Every page from 320 to 2560 pixels wide, without sideways scrolling
- The first phone screen at five sizes, from an iPhone SE to a phone held sideways, with the headline, both buttons and a large laptop in view
- A touch area of at least 44 px for every link
- The laptop's story, its captions and the way through its screen, scrolling in both directions
- A hard flick through the hero in both directions, with every caption in order
- The laptop's lid never leaping on a hard flick, the server opening in time on a fast scroll, and staying open between two turns of the wheel
- The open laptop staying whole in its picture, also at 1280 × 720
- A clear gap between the laptop and the text on phones, and the project link after the zoom
- The size of the 3D models, under 2.5 MB in total
- Section objects that stay closed at the bottom of the screen, are fully open in the middle and close again at the top
- Links, images, the PDF résumé and its match with the résumé page, security headers and the keyboard skip link
- The menu's marked section, and links that land in place before the pictures load
- Reduced motion, no JavaScript and failed model downloads

## Not covered

The tests use Chromium with emulated screens. Physical phones, Safari and Firefox have not been tested, and automated scans do not certify accessibility.

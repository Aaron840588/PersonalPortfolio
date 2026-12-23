# Aaron Tagapan

[**View portfolio**](https://aarontagapan.vercel.app/) · [Résumé](https://aarontagapan.vercel.app/resume) · [Build and accessibility checks](https://github.com/Aaron840588/PersonalPortfolio/actions/workflows/quality.yml)

I'm a BS Information Systems graduate focused on IT operations, application support, systems analysis, and QA/UAT. My portfolio shows how I approach the everyday work behind a business system, from tracking stock through production to managing appointments and invoices.

[![Dark portfolio homepage with a three-layer device lit by amber trails](.github/portfolio.png)](https://aarontagapan.vercel.app/)

## Selected work

| Case study | What to explore |
| --- | --- |
| [H+H Hub](https://aarontagapan.vercel.app/work/hh-hub) | Follow inventory through production, costing, sales, and consignment. |
| [Pet-Care CRM](https://aarontagapan.vercel.app/work/pet-care-crm) | Explore customer records, booking calendars, invoicing, and report exports in a pet-care operations prototype. |

Both demos use fictional records and reset on refresh. H+H Hub disables private uploads, Google Sheets accounts, and push delivery. Pet-Care CRM keeps demo records in memory. The case studies link to separate proprietary projects.

## How the hero works

The three plates represent **people, process, and systems**. Scroll to separate them, see how the layers fit together, and bring the device back into focus. Phones use a shorter sequence.

- **Model and lighting** — [Blender builds the device](tools/device.py). [Three.js and React Three Fiber](src/components/hero/SystemScene.tsx) light the brushed metal and coated glass with a procedural studio environment.
- **Section layers** — [Blender Cycles renders](tools/layers.py) one slow turn of each plate. CSS scroll timelines step through the frames beside the section that layer stands for, with no extra JavaScript. Browsers without scroll timelines, and visitors who prefer reduced motion, see a still.
- **Amber trails** — [A tracing script](tools/trace-light.mjs) samples the motion of a Google Flow clip. GSAP ScrollTrigger coordinates the camera and [SVG strands](src/components/hero/AmberLight.tsx) as you scroll in either direction. The browser loads the motion data without downloading a video.
- **Accessibility** — The page shows a still image while the 3D scene loads. Reduced motion or unavailable WebGL 2 keeps that image in place. The scene pauses offscreen. Keyboard users can skip to the main content and follow visible focus indicators.

## Run locally

The site uses Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4. Use **Node.js 24** and npm. The model, poster, and motion data are included.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). To run lint, type checking, the production build, and Playwright tests with axe-core, run the following commands.

```sh
npx playwright install chromium
npm run check
```

<details>
<summary>Rebuild the hero assets (optional)</summary>

Run from the repository root with Blender 5.3 and glTF Transform 4.5.1. Keep vertex streams separate for geometry batching.

```sh
blender -b --factory-startup -P tools/device.py
npx --yes @gltf-transform/cli@4.5.1 dedup studio.glb public/device.glb --vertex-layout separate
```

To re-render the section layers, install Pillow and use any folder outside the repository for the frames.

```sh
blender -b --factory-startup -P tools/layers.py -- ../layer-frames 28
python tools/pack-layers.py ../layer-frames
```

To regenerate [amber.json](src/components/hero/amber.json), install FFmpeg and supply the original Flow export separately.

```sh
node tools/trace-light.mjs path/to/Flow-Amber.mp4
```

</details>

## Deployment and maintenance

Vercel deploys `main` to [aarontagapan.vercel.app](https://aarontagapan.vercel.app/). GitHub Actions runs [quality checks](.github/workflows/quality.yml) for pull requests and pushes to `main`.

- [Release notes](RELEASE_NOTES.md) and [validation results](VALIDATION_REPORT.md)
- [Design tokens](src/app/globals.css) and [project content](src/data/projects.ts)
- [Content sources](CONTENT_SOURCE.md) and [portfolio strategy](PORTFOLIO_STRATEGY.md)

Keep private records, production credentials, and unreviewed screenshots out of the repository. Older design research documents describe previous releases.

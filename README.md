# Aaron Tagapan

[**View portfolio**](https://aarontagapan.vercel.app/) · [Résumé](https://aarontagapan.vercel.app/resume) · [Build and accessibility checks](https://github.com/Aaron840588/PersonalPortfolio/actions/workflows/quality.yml)

I'm a BS Information Systems graduate focused on IT operations, application support, systems analysis, and QA/UAT. My portfolio shows how I approach the everyday work behind a business system, from tracking stock through production to managing appointments and invoices.

[![Dark portfolio homepage with People, Process and Systems beside a laptop whose screen, keys and base float apart](.github/portfolio.png)](https://aarontagapan.vercel.app/)

## Selected work

| Case study | What to explore |
| --- | --- |
| [H+H Hub](https://aarontagapan.vercel.app/work/hh-hub) | Follow inventory through production, costing, sales, consignment, and bookkeeping. |
| [Pet-Care CRM](https://aarontagapan.vercel.app/work/pet-care-crm) | Explore customer records, booking calendars, invoicing, and report exports in a pet-care operations app. |

Both apps were built for real clients. The public demos use fictional records and reset on refresh. H+H Hub disables private uploads, Google Sheets accounts, outgoing email, and push delivery. Pet-Care CRM keeps demo records in memory. The case studies link to separate proprietary projects.

## How the hero works

The hero is a laptop running a small operations dashboard. Scroll to turn it once around and watch ten parts come away while its back is turned. It stops at each layer: the dashboard floats out of the screen for **people**, the keys rise in a wave for **process**, and the lid shuts to uncover the fans, circuit board and battery for **systems**. Then it closes up and opens on the real H+H Hub demo, and the page goes through the screen into the selected work, with a link straight to that project. Phones get the same story with one caption at a time, and a phone held sideways shows the copy and the laptop side by side.

- **Models** — [One Blender script](tools/laptop.py) builds the laptop and [another](tools/objects.py) the server, clipboard and headset. Soft shadows are baked into vertex colours, so each plain part of the laptop is a single draw call with no texture.
- **Artwork** — [One image](tools/laptop-art.mjs) holds the dashboard, the key letters, the circuit board and the speaker grille.
- **Hero** — [The laptop's parts](src/components/hero/laptop.ts) and [its scroll timeline](src/components/hero/SystemScene.tsx) use Three.js, React Three Fiber and GSAP. A frame is drawn only when you scroll or move the pointer, and slower devices drop to a lighter resolution.
- **Through the screen** — [A sharp copy of the dashboard](src/components/hero/dive.ts) is laid exactly over the laptop's display, then both grow together. The 3D scene holds still meanwhile, so the browser only moves two layers.
- **Motion** — The scroll moves one clock, which [travels there](src/components/hero/chase.ts) with a top speed. The camera, the parts and the captions all follow it, so a hard flick never makes the laptop leap or mixes up the captions. The parts set off by that clock but travel in their own time, so they may arrive a moment after their caption, and slow devices keep real time.
- **Phones** — The laptop fills almost all the height the headline and both buttons leave free, from an iPhone SE up, and every link has at least 44 px to tap. The 3D setup runs in small steps behind a still picture.
- **Light** — [A small studio](src/components/hero/studio.ts) of soft boxes and strips, rendered once, gives the metal its reflections and its cool and warm outlines, while foam, cloth and paper stay neutral. [The ground](src/components/hero/floor.ts) is one flat sheet with a pool of light and a soft shadow, worked out per pixel.
- **Section objects** — [Three short acts](src/components/hero/acts.ts) share [one small canvas](src/components/hero/objects.ts). The server's drawers slide out and its lights come on, the clipboard's pages fan out while a pen ticks them off, and the headset comes apart around its speakers. Each makes one full turn as its section crosses the screen, and is open around the middle of it, also when scrolling faster. The page ends before the headset leaves, so it stops open and facing you.
- **Lower half** — [Three sheets of paperwork](src/components/home/Sheets.tsx) stack up beside the internship highlights, [a patch panel](src/components/home/PatchPanel.tsx) runs cables from each project, the internship and hands-on practice to the skills used there, and [a timeline](src/components/home/Timeline.tsx) puts school, internship and training on one scale. The stacking is plain CSS, and every fact is also in the page as text.
- **Project pages** — [One sample record](src/data/walkthroughs.ts) runs through each system on [a cable of steps](src/components/projects/ProcessRun.tsx), with figures taken from the demo itself. [The screens](src/components/projects/ScreenTour.tsx) then zoom in on the part being talked about.
- **Résumé** — [The page](src/data/resume.ts) repeats the PDF as text, and a test fails if the two differ.
- **Smaller models** — [A packing script](tools/pack.mjs) rearranges each model so that it compresses to about half the size. [The page](src/components/hero/unpack.ts) restores it exactly. Run the script after exporting from Blender.
- **Shared links** — [A script](tools/share-image.mjs) photographs the laptop, the light and the name for link previews.
- **Amber trails** — [A tracing script](tools/trace-light.mjs) samples the motion of a Google Flow clip. GSAP ScrollTrigger coordinates the camera and [SVG strands](src/components/hero/AmberLight.tsx) as you scroll in either direction. The browser loads the motion data without downloading a video.
- **Frame meter** — Add `?fps` to the address to see skipped frames on a real device, and whether the page or the graphics caused them.
- **Accessibility** — Each object shows a still image until its 3D model loads. Reduced motion or unavailable WebGL 2 keeps the stills in place. Keyboard users can skip to the main content and follow visible focus indicators.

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

Run from the repository root with Python 3.13, `pip install bpy==5.3.0 pillow`, and glTF Transform 4.5.1. [kit.py](tools/kit.py) holds the shared modelling tools.

```sh
python tools/laptop.py ../objects --art
python tools/objects.py ../objects
node tools/laptop-art.mjs ../objects
node tools/clipboard-art.mjs ../objects
for name in laptop server clipboard headset; do
  npx --yes @gltf-transform/cli@4.5.1 quantize ../objects/$name.glb public/models/$name.glb --quantize-normal 8
done
for name in laptop-art clipboard-art; do
  python -c "from PIL import Image; Image.open('../objects/$name.png').convert('RGB').save('public/models/$name.webp', quality=82)"
done
```

The loading stills come from the site itself. Start it, then run the following commands.

```sh
node tools/stills.mjs http://localhost:3000 ../objects
for name in laptop server clipboard headset; do
  python -c "from PIL import Image; Image.open('../objects/$name.png').save('public/models/$name.webp', quality=76, alpha_quality=100, method=6)"
done
```

The picture at the top of this page and the one shown when the link is shared are taken from the running site too.

```sh
node tools/hero-image.mjs http://localhost:3000
node tools/share-image.mjs http://localhost:3000
```

`hub.webp` and `hub-small.webp` are the [H+H Hub demo](https://food-operations-erp-demo.vercel.app)'s dashboard at 1280×800, with its fictional records.

To regenerate [amber.json](src/components/hero/amber.json), install FFmpeg and supply the original Flow export separately.

```sh
node tools/trace-light.mjs path/to/Flow-Amber.mp4
```

</details>

## Deployment and maintenance

Vercel deploys `main` to [aarontagapan.vercel.app](https://aarontagapan.vercel.app/). GitHub Actions runs [quality checks](.github/workflows/quality.yml) for pull requests and pushes to `main`.

- [Release notes](RELEASE_NOTES.md) and [latest test results](VALIDATION_REPORT.md)
- [Design guide](design.md), [design tokens](src/app/globals.css) and [project content](src/data/projects.ts)
- [Handoff](HANDOFF.md): where the work stands and how to continue it
- [Content sources](CONTENT_SOURCE.md) and [portfolio strategy](PORTFOLIO_STRATEGY.md)
- [Archive](docs/archive/README.md) of documents about earlier versions

Keep private records, production credentials, and unreviewed screenshots out of the repository.

# Handoff

Read this first when you continue the work on a new computer, in a new chat or with another account. Last updated December 27, 2026.

## Where things stand

- Everything is on `main` and live at [aarontagapan.vercel.app](https://aarontagapan.vercel.app/). [Pull request 40](https://github.com/Aaron840588/PersonalPortfolio/pull/40), with the new materials, lighting, shadows and smoother movement, was merged on December 27, 2026.
- All tests passed on GitHub and on the owner's computer before the merge. The [release notes](RELEASE_NOTES.md) list what changed, and the [validation report](VALIDATION_REPORT.md) lists the results.
- No work is half done.

## What is left

- Ask the owner whether the movement feels right on the live site, scrolling fast and slow.
- Physical phones, Safari and Firefox have not been tested.

## The owner's rules

- Keep the design and the résumé content.
- Use simple wording, on the site and in answers.
- Show "AT" only in the top menu logo. The browser-tab and phone icons show it too, and the owner decided to keep them as they are.
- Never show a phone number.
- Never skip or weaken a test.
- Do not push, merge or deploy until the owner says so. Each new push needs a new yes.
- Start new work on a new branch from `main`. Merging to `main` updates the live site.
- Do not discard, reset or stash work. Check that no passwords, keys or stray files are included in a commit.
- Split work across several agents where possible. Browser tests still run one at a time.

## Set up a new computer

Install [Git](https://git-scm.com/) and [Node.js 24](https://nodejs.org/), then run:

```bash
git clone https://github.com/Aaron840588/PersonalPortfolio.git
cd PersonalPortfolio
npm ci
npx playwright install chromium
npm run build
npm start -- -p 3100
```

Open <http://127.0.0.1:3100>. Anyone can download the project, but pushing needs a GitHub account with write access to it.

## Test

Stop the server before a build, because a build replaces the files that it serves.

```bash
npm run lint
npm run typecheck
npm run build
npx playwright test --workers=1
```

- Use one worker. Two browsers at once share the graphics card and give false failures.
- To run the suite in shorter parts, add `--shard=1/8` to `--shard=8/8`, one after the other.
- GitHub draws without a graphics card, at only a few frames a second. A test that passes here can fail there, so check slow frames too, as below.

## Check the movement

With the server running, this records every frame of the laptop and the section objects while it turns the mouse wheel. Each run takes about a minute.

```bash
node tools/motion.mjs http://127.0.0.1:3100
node tools/motion.mjs http://127.0.0.1:3100 --slow=130
```

The second command acts like a computer that needs 130 ms for each frame. On a normal computer, expect about these results:

| Measure | Good | Before pull request 40 |
| --- | --- | --- |
| Laptop lid (`lean`), change of speed in one frame | about 0.1 or less | up to 1.1 |
| Section objects open at the middle, fast scroll | over 95% | about 20% |
| Section objects open at the middle, very fast scroll | about 90% | about 6% |

On a slow computer, a very fast scroll can still pass an object before it is open.

## Where the movement lives

| File | What it does |
| --- | --- |
| [SystemScene.tsx](src/components/hero/SystemScene.tsx) | The hero: `pace()` moves the story clock, `aim()` says where each part should be |
| [objects.ts](src/components/hero/objects.ts) | The server, clipboard and headset, drawn on one shared canvas |
| [chase.ts](src/components/hero/chase.ts) | `chase()` moves a part evenly to its place; `stepper()` keeps real time on slow devices |
| [laptop.ts](src/components/hero/laptop.ts) | Poses the laptop and the camera |
| [portfolio.spec.ts](tests/portfolio.spec.ts) | All tests |

The [README](README.md) explains the hero and the picture tools, and [design.md](design.md) holds the design rules.

## Prompt for the new chat

Open the `PersonalPortfolio` folder in Claude Code and paste this:

```text
Continue my portfolio project. Read HANDOFF.md first, then AGENTS.md, design.md and RELEASE_NOTES.md, and follow the owner's rules in HANDOFF.md.

Set the project up if needed. Then:
1. Make sure this computer has the latest main, and check that GitHub's tests passed on it.
2. Run lint, type checking, the build and every test on this computer, one browser at a time.
3. Open the site so I can look at it, and tell me in simple words where things stand and what is left.

Use several agents where the work can be split. Do not push, merge or deploy until I say so.
```

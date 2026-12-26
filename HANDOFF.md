# Handoff

Read this first when you continue the work on a new computer, in a new chat or with another account. Last updated December 27, 2026.

## Where things stand

- The work is on the branch `local/portfolio-motion`, in [pull request 40](https://github.com/Aaron840588/PersonalPortfolio/pull/40) into `main`. It is open, and must not be merged or deployed until the owner says so.
- The new materials, lighting, shadows and smoother movement are finished. The [release notes](RELEASE_NOTES.md) list what changed, and the [validation report](VALIDATION_REPORT.md) lists the test results.
- GitHub's tests failed on commit `507b7a2`. One new test, about section objects opening in time, failed because objects opened too late on a slow machine. The commit that adds this file fixes that. **Check that GitHub's tests pass on it before anything else.**
- Before that fix, two tests about the hero's first caption sometimes needed a second try on GitHub: "the hero presents one layer at a time beside its text" and "phones get the whole layer story, one caption at a time". The fix should help. If they still do, look at how slowly the hero starts, not at the time limit.

## What is left

1. Confirm that GitHub's tests pass on the latest commit.
2. Let the owner scroll through the site, fast and slow, and say whether the movement feels right.
3. Merge only when the owner says so. Merging to `main` updates the live site.
4. Waiting for the owner's decision: the browser-tab and phone icons still show "AT" ([icon.tsx](src/app/icon.tsx), [apple-icon.tsx](src/app/apple-icon.tsx)), although the rule below allows it only in the menu logo. The owner was asked, so do not change it unasked.

## The owner's rules

- Keep the design and the résumé content.
- Use simple wording, on the site and in answers.
- Show "AT" only in the top menu logo.
- Never show a phone number.
- Never skip or weaken a test.
- Do not push, merge or deploy until the owner says so. Each new push needs a new yes.
- Do not discard, reset, stash or switch branches. Check that no passwords, keys or stray files are included in a commit.
- Split work across several agents where possible. Browser tests still run one at a time.

## Set up a new computer

Install [Git](https://git-scm.com/) and [Node.js 24](https://nodejs.org/), then run:

```bash
git clone --branch local/portfolio-motion https://github.com/Aaron840588/PersonalPortfolio.git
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

| Measure | Good | Before the fix |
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

Stay on the branch local/portfolio-motion. Set the project up if needed. Then:
1. Check whether the GitHub tests passed on the latest commit of pull request 40. If not, find the cause and fix it without weakening a test.
2. Run lint, type checking, the build and every test on this computer, one browser at a time.
3. Open the site so I can look at it, and tell me in simple words where things stand and what is left.

Use several agents where the work can be split. Do not push, merge or deploy until I say so.
```

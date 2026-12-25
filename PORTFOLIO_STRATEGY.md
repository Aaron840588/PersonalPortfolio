# Portfolio strategy

## Strategy in one sentence

Present Aaron as an operations-and-systems candidate through a calm, recruiter-scannable portfolio where professional experience establishes trust, two AI-assisted client projects show practical curiosity, and technology supports the story without becoming the identity.

## Audience and positioning

The primary audience is recruiters and hiring managers screening entry-level roles in IT operations, application or systems support, MIS, QA/UAT, systems analysis, cloud support, and business technology. Technical reviewers are a secondary audience who may inspect repositories, implementation details, and testing evidence after the professional story is clear.

Use this professional label consistently:

**IT Operations · Systems · Business Technology**

The core positioning is:

**Information Systems graduate focused on IT operations, application support, systems analysis, and QA/UAT.**

Lead with workflows, documentation, requirements, testing, data, support, and cloud platforms. Present frameworks and programming languages as implementation tools. Do not position Aaron as senior, an expert, a Software Architect, an AI Engineer, a Cloud Engineer, or a Full-Stack Engineer by profession.

Label the two featured applications as AI-assisted apps built for clients, without naming the clients. Describe Aaron’s role as defining workflows, iterating with coding tools, reviewing the implementation, testing the result, and documenting limits. Do not imply conventional software-engineering employment or unaided authorship.

## The 30-second recruiter test

The first viewport and one short scroll should answer:

1. Who is Aaron and which roles fit?
2. What professional evidence supports that direction?
3. Which two systems best demonstrate that judgment?
4. What did Aaron personally contribute?
5. How can a recruiter inspect the work or contact Aaron?

If a section repeats one of those answers without adding evidence, remove or merge it.

## Homepage

1. **Hero.** Name, availability, one headline, one short paragraph, and two actions: selected work and the résumé. Scrolling takes the laptop apart into people, process and systems, then goes through its screen into the work.
2. **Selected work.** Two large features, not a card grid: H+H Hub first, for its systems depth, then Pet-Care CRM. Each has a real screenshot, a short problem and role, the technology, and links to the case study, the demo and the source.
3. **MIS internship.** The only professional experience, and unmistakably that. Role, dates, 486 hours, and three responsibilities beside the paperwork they produced.
4. **Skills and tools.** A patch panel that connects each skill to the project, internship or practice where it was used, then education and training on one timeline.
5. **Contact.** One question, the kinds of roles, and direct links. No contact form.

## Case studies

Both follow the same order, so reviewers can compare them: the project and its live demo, the problem, one sample record followed through the system, Aaron's role, a tour of the screens, then implementation, checks, trade-offs and limits.

## Project boundaries

- Both are AI-assisted apps built for clients. The public demos use fictional records that reset on refresh. Say what each demo leaves out.
- Both repositories are public for review, but proprietary and not open source.
- Pet-Care CRM is a display label, not a legal business or client.
- Demo status and test dates are in [CONTENT_SOURCE.md](CONTENT_SOURCE.md). Recheck a demo before changing its status.

## Content reduction rules

- State the professional positioning once in the hero and support it with evidence elsewhere.
- Prefer one strong sentence over a headline plus two paragraphs saying the same thing.
- Keep three to five points per content group.
- Remove the evidence ledger, systems-behind-the-work explanation, repeated metric rails, excessive indexes, skill pills, and duplicated project summaries.
- Do not turn test counts or route counts into business-impact metrics.
- Do not invent revenue, adoption, time savings, project scale, employers, private clients, credentials, or outcomes.
- Preserve useful alt text and concise captions; do not hide essential information inside screenshots.

## Visual and motion direction

See [design.md](design.md). The 3D pictures introduce the story; the projects and the internship remain the evidence.

## Accessibility and performance

- Use semantic landmarks, one H1 per route, sequential headings, descriptive links, and a skip link.
- Preserve visible focus states and approximately 44px interaction targets.
- Keep demo status and evidence boundaries visible in text rather than tooltips or color alone.
- Maintain DOM order that matches the visual reading order at every breakpoint.
- Support narrow reflow without horizontal page scrolling.
- Server-render factual content and keep client-side motion or interaction islands small.
- Use `next/image` with accurate dimensions and `sizes`; support desktop and mobile screenshot aspect ratios without forced letterboxing.
- Treat LCP ≤2.5s, INP ≤200ms, and CLS ≤0.1 as targets, not unmeasured claims.

## Truthfulness rules

1. Trace every meaningful title, date, metric, technology, repository, and demo action to [CONTENT_SOURCE.md](./CONTENT_SOURCE.md).
2. Distinguish résumé claims, repository evidence, and verified live behavior.
3. Treat deployment status as time-sensitive and reverify before changing availability language.
4. Use only reviewed, privacy-safe screenshots and synthetic records.
5. Omit unsupported claims instead of softening them with vague language.
6. Do not expose Aaron's phone number anywhere on the public site, including the downloadable résumé.
7. Explain AI only as a support for research, implementation, testing, debugging, documentation, or verification where accurate.

## Final review

- Can a recruiter identify Aaron's role direction before seeing a framework name?
- Do the two projects stay the strongest evidence, whatever the 3D does?
- Is Gardenia clearly professional experience?
- Can every section be scanned without reading repeated copy?
- Are both demos described accurately, with their limits?
- Does each case study show the problem, Aaron’s role, the workflow, the implementation and its limits?
- Can keyboard and reduced-motion users reach every action and all meaningful content?
- Can a skeptical reviewer trace every material claim to a source?

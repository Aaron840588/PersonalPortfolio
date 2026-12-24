import Image from "next/image";
import Link from "next/link";
import type { FeaturedProject, SourcedClaim, Walkthrough } from "@/types/portfolio";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { DrawOnView } from "@/components/home/DrawOnView";
import { walkthroughs } from "@/data/walkthroughs";
import { ProcessRun } from "./ProcessRun";
import { ScreenTour } from "./ScreenTour";

type CaseStudyPageProps = {
  project: FeaturedProject;
  nextProject: FeaturedProject;
};

function ClaimList({ claims }: { claims: readonly SourcedClaim[] }) {
  return (
    <ul className="claim-list">
      {claims.map((claim) => (
        <li key={claim.text}>{claim.text}</li>
      ))}
    </ul>
  );
}

export function CaseStudyPage({ project, nextProject }: CaseStudyPageProps) {
  const programmingLanguages = new Set(["JavaScript", "Python", "TypeScript"]);
  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.name,
    description: project.summary.text,
    codeRepository: project.repository.href,
    programmingLanguage: project.technologies
      .map((technology) => technology.name)
      .filter((technology) => programmingLanguages.has(technology)),
    author: {
      "@type": "Person",
      name: "Aaron Tagapan",
    },
  };

  const [dashboard] = project.media;
  const walk: Walkthrough = walkthroughs[project.id as keyof typeof walkthroughs];

  const ext = { target: "_blank", rel: "noreferrer" } as const;
  const newTab = <span className="sr-only"> (opens in a new tab)</span>;

  const sections = [
    {
      id: "implementation",
      title: "Implementation and checks",
      intro: "The tools, technical choices and verification behind the demo.",
      rows: [
        ["Technical setup", project.caseStudy.technicalImplementation],
        ["Checks and known behavior", project.caseStudy.testingAndReliability],
      ],
    },
    {
      id: "reflection",
      title: "Limits and lessons",
      intro: "What was traded off, and what I would carry into the next system.",
      rows: [
        ["Challenges and tradeoffs", project.caseStudy.challengesAndTradeoffs],
        ["Lessons learned", project.caseStudy.lessonsLearned],
      ],
    },
  ] as const;

  return (
    <>
      <main id="main-content">
        <DrawOnView />
        <section aria-labelledby="case-title" className="relative isolate overflow-hidden pt-20 sm:pt-24">
          <div className="shell">
            <Link className="link tap inline-block py-2.5 text-[0.95rem] text-ink-2" href="/#work">
              Back to selected work
            </Link>
            <div className="mt-5 grid items-center gap-7 lg:mt-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <p className="text-spark">
                  {project.type}
                </p>
                <h1 id="case-title" className="mt-3 text-[clamp(2.6rem,5.3vw,4.6rem)] font-semibold leading-[0.95] tracking-[-0.045em]">
                  {project.name}
                </h1>
                <p className="mt-6 max-w-2xl text-[1.2rem] leading-relaxed text-ink-2">{project.statement.text}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {project.liveDemo ? (
                    <a className="btn btn-primary" href={project.liveDemo.href} {...ext}>
                      {project.id === "hh-hub" ? project.liveDemo.label : "Open public demo"}
                      {newTab}
                    </a>
                  ) : null}
                  <a className="btn btn-ghost" href={project.repository.href} {...ext}>
                    View repository
                    {newTab}
                  </a>
                </div>
                <p className="mt-5 flex gap-3 text-[0.93rem] text-ink-2">
                  <span className="live-dot mt-2 shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="text-ink">{project.demoStatus.label}.</strong> {project.demoStatus.detail}
                  </span>
                </p>
              </div>
              <figure className="min-w-0 lg:col-span-7">
                <a href={dashboard.src} {...ext} className="group block">
                  <Image src={dashboard.src} alt={dashboard.alt} width={dashboard.width} height={dashboard.height}
                    sizes="(min-width: 80rem) 42rem, (min-width: 64rem) 54vw, 94vw"
                    loading="eager" className="w-full rounded-md border border-line-2" />
                  <span className="mt-2 flex min-h-11 items-center justify-between text-sm text-ink-2">
                    Demo dashboard
                    <span className="link">View full size ↗{newTab}</span>
                  </span>
                </a>
              </figure>
            </div>

            <nav aria-label="Case study sections" className="mt-6 flex flex-wrap gap-x-6 text-ink-2">
              <a href="#run-heading" className="link tap py-3">Walkthrough</a>
              <a href="#my-role" className="link tap py-3">My role</a>
              <a href="#tour-heading" className="link tap py-3">Screens</a>
              <a href="#implementation-heading" className="link tap py-3">Checks</a>
            </nav>
            <dl className="mt-3 grid gap-4 border-y border-line py-6 text-[0.95rem] sm:grid-cols-3">
              <div>
                <dt className="text-mute">Period</dt>
                <dd className="text-ink">{project.period.label}</dd>
              </div>
              <div>
                <dt className="text-mute">Repository</dt>
                <dd className="text-ink">{project.repository.licenseLabel}</dd>
              </div>
              <div>
                <dt className="text-mute">Stack</dt>
                <dd className="text-ink">
                  {project.technologies.slice(0, 4).map((t) => t.name).join(", ")}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section aria-labelledby="run-heading" className="shell pb-20 pt-16 sm:pb-28 sm:pt-24">
          <div className="max-w-2xl">
            <h2 id="run-heading" className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold">
              {walk.title}
            </h2>
            <p className="mt-4 text-ink-2">{walk.intro}</p>
          </div>
          <ProcessRun stations={walk.stations} />
          {walk.also ? <p className="mt-10 max-w-[44rem] text-[0.95rem] text-mute">{walk.also}</p> : null}
        </section>

        <section aria-labelledby="brief-heading" className="border-y border-line bg-night-2 py-20 sm:py-28">
          <div className="shell grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 id="brief-heading" className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold">
                Project brief
              </h2>
              <div className="mt-6 grid gap-5 text-[1.08rem] leading-relaxed text-ink-2">
                <p className="text-ink">{project.caseStudy.problem.text}</p>
                <p>{project.caseStudy.systemResponse.text}</p>
                <p>{project.caseStudy.operationalContext.text}</p>
              </div>
            </div>
            <div className="border-t border-line-2 pt-6 lg:col-span-5">
              <h3 id="my-role" className="text-[1.4rem] font-semibold">My role</h3>
              <div className="mt-5">
                <ClaimList claims={project.caseStudy.responsibilities} />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="tour-heading" className="shell pt-20 sm:pt-28">
          <div className="max-w-2xl">
            <h2 id="tour-heading" className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold">
              A closer look
            </h2>
            <p className="mt-4 text-ink-2">
              Real screens from the public demo, filled with sample data. Select one to see the whole screen.
            </p>
          </div>
          <ScreenTour media={project.media} stops={walk.stops} />
        </section>

        <section aria-labelledby="users-heading" className="shell pt-10 sm:pt-16">
          <h2 id="users-heading" className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold">
            Who uses it
          </h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {project.caseStudy.usersAndRoles.map(({ text }) => (
              <li key={text} className="border-t border-line-2 pt-5 text-ink-2">{text}</li>
            ))}
          </ul>
        </section>

        {sections.map((section) => (
          <section key={section.id} aria-labelledby={`${section.id}-heading`} className="shell py-20 sm:py-24">
            <div className="max-w-2xl">
              <h2 id={`${section.id}-heading`} className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold">
                {section.title}
              </h2>
              <p className="mt-3 text-ink-2">{section.intro}</p>
            </div>
            <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
              {section.rows.map(([title, claims]) => (
                <article key={title} className="border-t border-line-2 pt-6">
                  <h3 className="text-[1.3rem] font-semibold">{title}</h3>
                  <div className="mt-5">
                    <ClaimList claims={claims} />
                  </div>
                </article>
              ))}
            </div>
            {section.id === "implementation" ? (
              <p className="mt-10 max-w-[48rem] text-[0.95rem] text-mute">
                Key technologies:{" "}
                <span className="text-ink-2">{project.technologies.map((t) => t.name).join(", ")}</span>
              </p>
            ) : null}
            {section.id === "reflection"
              ? project.caseStudy.contentWarnings.map((warning) => (
                  <p key={warning.text} className="mt-8 max-w-3xl text-[0.92rem] text-mute">
                    <strong className="text-ink-2">Note.</strong> {warning.text}
                  </p>
                ))
              : null}
          </section>
        ))}

        <section aria-labelledby="next-project-heading" className="border-t border-line">
          <Link
            href={nextProject.caseStudyHref}
            className="shell group flex flex-wrap items-end justify-between gap-6 py-20 sm:py-28"
          >
            <span>
              <span className="block text-mute">Next case study</span>
              <span
                id="next-project-heading"
                role="heading"
                aria-level={2}
                className="mt-2 block font-display text-[clamp(2.6rem,7vw,5.5rem)] font-semibold leading-none tracking-[-0.04em] transition-colors group-hover:text-signal"
              >
                {nextProject.name}
              </span>
            </span>
            <span className="btn btn-ghost">Read case study</span>
          </Link>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(softwareJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

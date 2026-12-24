import { AmberLight } from "@/components/hero/AmberLight";
import Image from "next/image";
import Link from "next/link";
import { HeroScene } from "@/components/hero/HeroScene";
import { SectionObjects } from "@/components/hero/SectionObjects";
import { DrawOnView } from "@/components/home/DrawOnView";
import { PatchPanel, type Source } from "@/components/home/PatchPanel";
import { sheets } from "@/components/home/Sheets";
import { Timeline } from "@/components/home/Timeline";
import { ProjectFeature } from "@/components/projects/ProjectFeature";
import { SectionHeading } from "@/components/ui/LayerMark";
import { primaryExperience } from "@/data/experience";
import { profile } from "@/data/profile";
import { featuredProjects } from "@/data/projects";

const capabilityGroups = [
  {
    title: "IT operations",
    note: "Keeping machines and users running.",
    items: ["Windows 10/11", "Hardware diagnostics", "Driver management", "VirtualBox", "Linux fundamentals", "PC assembly"],
  },
  {
    title: "Systems and cloud",
    note: "Where the data lives and ships.",
    items: ["Supabase", "Firebase", "Vercel", "PostgreSQL", "REST APIs", "GitHub"],
  },
  {
    title: "Business systems",
    note: "Turning how work happens into specs.",
    items: ["Requirements", "Process flows", "Functional specifications", "UAT", "QA", "Data modeling"],
  },
  {
    title: "AI-assisted prototyping",
    note: "Building working tools to test ideas.",
    items: ["AI-assisted coding", "Next.js", "React", "TypeScript", "Python", "Workflow automation"],
  },
] as const;

/** Only skills backed by the project pages, the internship summary, or Aaron's own account. */
const skillSources: readonly Source[] = [
  {
    name: featuredProjects[0].name,
    type: featuredProjects[0].type,
    uses: ["Supabase", "PostgreSQL", "Vercel", "REST APIs", "GitHub", "Process flows", "QA", "Data modeling", "AI-assisted coding", "Next.js", "React", "TypeScript", "Python"],
  },
  {
    name: featuredProjects[1].name,
    type: featuredProjects[1].type,
    uses: ["Firebase", "Vercel", "GitHub", "Process flows", "QA", "AI-assisted coding", "React"],
  },
  {
    name: "MIS internship",
    type: primaryExperience.organization,
    uses: ["Requirements", "Process flows", "Functional specifications", "UAT", "QA"],
  },
  {
    name: "School and my own PC",
    type: "Hands-on practice",
    uses: capabilityGroups[0].items,
  },
];

const external = { target: "_blank", rel: "noreferrer" } as const;

function NewTab() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

export default function Home() {
  return (
    <main id="main-content">
      <SectionObjects />
      {/* Hero */}
      <section
        aria-labelledby="hero-title"
        className="masthead relative isolate"
      >
        <div className="hero-stage relative flex min-h-svh flex-col overflow-hidden">
        <AmberLight />
        <div className="hero-veil" aria-hidden="true" />
        <div className="sculpture">
          <HeroScene />
          <div aria-hidden="true" className="scroll-hint"><span /> Scroll to explore</div>
        </div>

        <div className="hero-exit shell relative flex flex-1 flex-col justify-end pb-10 lg:justify-center lg:pb-0 lg:pt-16">
          <div className="hero-copy max-w-[44rem]">
            <p className="hero-fade flex items-center gap-2.5 text-[0.95rem] text-ink-2">
              <span className="live-dot" aria-hidden="true" />
              Open to IT and systems support roles
            </p>
            <h1
              id="hero-title"
              className="mt-6 text-[clamp(2.1rem,5.8vw,4.8rem)] font-semibold leading-[0.95] tracking-[-0.045em]"
            >
              <span className="hero-line"><span>People, process</span></span>
              <span className="hero-line"><span>and the systems</span></span>
              <span className="hero-line text-spark"><span>between them.</span></span>
            </h1>
            <p className="hero-fade mt-6 max-w-[30rem] text-[1.15rem] leading-relaxed text-ink-2">
              I’m Aaron Tagapan, an Information Systems graduate. I map workflows, test software and build tools for the people who use them.
            </p>
            <div className="hero-fade mt-9 flex flex-wrap items-center gap-3">
              <a className="btn btn-primary" href="#work">
                View selected work<span aria-hidden="true">↓</span>
              </a>
              <Link className="btn btn-ghost" href={profile.resume.pageHref}>
                Read résumé
              </Link>
            </div>
          </div>

          <dl className="hero-fade mt-12 grid grid-cols-1 gap-4 border-t border-line pt-6 text-[0.92rem] sm:grid-cols-3 lg:mt-14">
            <div>
              <dt className="font-semibold text-ink">486-hour internship</dt>
              <dd className="text-mute">MIS, Gardenia Philippines</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">2 live demos</dt>
              <dd className="text-mute">No login required</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">BS Information Systems</dt>
              <dd className="text-mute">National University, 2026</dd>
            </div>
          </dl>
        </div>
        <div className="layer-story shell" aria-hidden="true">
          {[
            ["People", "Understand what gets in someone’s way."],
            ["Process", "Map the steps and find the bottleneck."],
            ["Systems", "Build a tool and test it against the workflow."],
          ].map(([title, detail], i) => (
            <div className="layer-row" key={title}>
              <span>0{i + 1}</span>
              <div><strong>{title}</strong><p>{detail}</p></div>
            </div>
          ))}
        </div>
        {/* The end of the scroll story: through the laptop's screen, into the work. */}
        <div className="hero-dive" aria-hidden="true">
          <picture>
            {/* Share the laptop texture on small screens. Keep the full desktop crop. */}
            <source media="(max-width: 40rem)" srcSet="/models/hub-small.webp" />
            <Image src="/models/hub.webp" alt="" width={1920} height={1200} unoptimized loading="lazy" crossOrigin="anonymous" />
          </picture>
          <div className="hero-dive-shade">
            <p className="shell">
              <span className="dive-label">Selected work / 01</span>
              <strong>{featuredProjects[0].name}</strong>{featuredProjects[0].type}
            </p>
          </div>
        </div>
        </div>
      </section>

      {/* Work: the systems layer */}
      <section id="work" aria-labelledby="work-heading" className="shell scroll-mt-24 pb-28 pt-16 sm:pb-36 lg:pt-6">
        <SectionHeading
          id="work-heading"
          layer="systems"
          title="Selected work"
          intro="Two personal prototypes for real operating problems. I mapped the workflows, built them with AI-assisted coding, then tested and documented them."
        />
        <nav aria-label="Jump to a project" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 md:ml-[25%] md:pl-2">
          {featuredProjects.map((project, index) => (
            <a
              key={project.id}
              href={`#${project.id}`}
              className="group inline-flex items-baseline gap-2 text-[0.98rem] text-ink-2 transition-colors hover:text-ink"
            >
              <span className="text-sm font-medium tabular-nums text-mute">Fig. {index + 1}</span>
              <span className="border-b border-line-2 pb-0.5 transition-colors group-hover:border-spark">
                {project.name}
              </span>
            </a>
          ))}
        </nav>
        <div className="mt-20 grid gap-32 sm:gap-40">
          {featuredProjects.map((project, index) => (
            <ProjectFeature key={project.id} project={project} index={index + 1} />
          ))}
        </div>
      </section>

      {/* Experience: the process layer */}
      <section id="experience" aria-labelledby="experience-heading" className="shell scroll-mt-24 pb-28 sm:pb-36">
        <SectionHeading
          id="experience-heading"
          layer="process"
          title="MIS internship"
          intro="Requirements, process analysis, QA testing and UAT inside an enterprise MIS team."
        />
        <article className="mt-14">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-9 md:col-start-4">
              <h3 className="text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-tight">
                {primaryExperience.role}
              </h3>
              <p className="mt-1 text-[1.05rem] text-ink-2">
                {primaryExperience.department}, {primaryExperience.organization}
              </p>
              <p className="mt-8 max-w-[40rem] text-[1.1rem] leading-relaxed text-ink">
                {primaryExperience.summary.text}
              </p>
              <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-4 text-[0.95rem]">
                <div>
                  <dt className="text-mute">Period</dt>
                  <dd className="text-ink">{primaryExperience.period.label}</dd>
                </div>
                <div>
                  <dt className="text-mute">Time on site</dt>
                  <dd className="tabular-nums text-ink">{primaryExperience.hours} hours</dd>
                </div>
                <div>
                  <dt className="text-mute">Location</dt>
                  <dd className="text-ink">{primaryExperience.location}</dd>
                </div>
              </dl>
            </div>
          </div>
          <ul className="steps">
            {primaryExperience.highlights.map((highlight, index) => {
              const { title, Page } = sheets[index];
              return (
                <li key={title}>
                  <Page />
                  <div>
                    <h4 className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-semibold">{title}</h4>
                    <p className="mt-4 max-w-[34rem] text-[1.08rem] leading-relaxed text-ink-2">{highlight.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-14 text-[0.95rem] text-mute md:ml-[41.667%] md:pl-10">
            Focus areas: {primaryExperience.focusAreas.join(", ")}.
          </p>
        </article>
      </section>

      {/* Skills, education and training */}
      <section id="skills" aria-labelledby="skills-heading" className="shell scroll-mt-24 pb-28 sm:pb-36">
        <SectionHeading
          id="skills-heading"
          title="Skills and tools"
          intro="What I have used for support, documentation, testing, systems work and personal prototypes."
        />
        <PatchPanel units={capabilityGroups} sources={skillSources} />
        <div className="mt-28 sm:mt-36">
          <SectionHeading id="education-heading" title="Education and training" />
        </div>
        <Timeline />
      </section>

      {/* Contact: the people layer */}
      <footer id="contact" aria-labelledby="contact-heading" className="closing">
        <AmberLight className="closing-light" progress={.36} />
        <div className="shell pb-10">
        <SectionHeading id="contact-heading" layer="people" title="Hiring for IT operations or systems support?" />
        <div className="mt-10 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-9 md:col-start-4">
            <p className="max-w-[36rem] text-[1.1rem] text-ink-2">{profile.availability.text}</p>
            <a
              href={`mailto:${profile.email}`}
              className="group mt-10 inline-block font-display text-[clamp(1.35rem,4.2vw,3rem)] font-semibold tracking-[-0.03em] text-ink"
            >
              <span className="bg-[linear-gradient(var(--color-spark),var(--color-spark))] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 ease-[var(--ease-out-expo)] group-hover:bg-[length:100%_2px] group-focus-visible:bg-[length:100%_2px]">
                {profile.email}
              </span>
            </a>
            <nav aria-label="Contact references" className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-[1rem]">
              <a className="link" href="https://www.linkedin.com/in/aaron-tagapan1" {...external}>
                LinkedIn
                <NewTab />
              </a>
              <a className="link" href="https://github.com/Aaron840588" {...external}>
                GitHub
                <NewTab />
              </a>
              <Link className="link" href="/resume">
                Résumé
              </Link>
            </nav>
          </div>
        </div>
        <div className="mt-28 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-[0.88rem] text-mute">
          <p>Aaron Tagapan, {profile.location}</p>
          <p>Designed and built in 2026</p>
        </div>
        </div>
      </footer>
      <DrawOnView />
    </main>
  );
}

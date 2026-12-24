import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { profile } from "@/data/profile";
import { resume } from "@/data/resume";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Résumé",
  description:
    "Read or download Aaron Tagapan’s résumé covering IT operations, systems, business analysis, QA/UAT, cloud platforms, and AI-assisted personal projects.",
  path: "/resume",
});

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={title.toLowerCase().replaceAll(" ", "-")}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default function ResumePage() {
  const { experience } = resume;
  return (
    <>
      <main id="main-content" className="shell pb-24 pt-28 sm:pt-32">
        <div className="cv-actions">
          <Link className="link tap inline-block py-2.5 text-[0.95rem] text-ink-2" href="/">
            Back to portfolio
          </Link>
          <div className="flex flex-wrap gap-3">
            <a className="btn btn-primary" href={profile.resume.fileHref} download>
              Download PDF
            </a>
            <a className="btn btn-ghost" href={profile.resume.fileHref} target="_blank" rel="noreferrer">
              Open PDF
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>

        <article className="cv">
          <header>
            <h1>{profile.name}</h1>
            <p>{resume.headline.replaceAll(" | ", ", ")}</p>
            <ul>
              <li>{profile.location}</li>
              {profile.links.map(({ kind, href, value, external }) => (
                <li key={kind}>
                  <a className="tap" href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {value}
                    {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                  </a>
                </li>
              ))}
            </ul>
            <nav aria-label="Résumé sections" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-semibold">
              <a className="tap py-3" href="#professional-experience">Experience</a>
              <a className="tap py-3" href="#technical-skills">Skills</a>
              <a className="tap py-3" href="#selected-projects">Projects</a>
              <a className="tap py-3" href="#education">Education</a>
            </nav>
          </header>

          <Part title="Professional summary">
            <p>{resume.summary}</p>
          </Part>

          <Part title="Professional experience">
            <div className="cv-entry">
              <h3>{experience.title}</h3>
              <p className="cv-when">{experience.facts[1]}</p>
              <p className="cv-note">{experience.organization}<br />{experience.facts[0]}, {experience.facts[2]}</p>
              <ul>
                {experience.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          </Part>

          <Part title="Technical skills">
            <dl>
              {resume.skills.map(([group, items]) => (
                <div key={group}><dt>{group}</dt><dd>{items}</dd></div>
              ))}
            </dl>
          </Part>

          <Part title="Selected projects">
            {resume.projects.map((project) => (
              <div key={project.title} className="cv-entry">
                <h3>{"href" in project ? <Link className="tap" href={project.href}>{project.title}</Link> : project.title}</h3>
                <p className="cv-when">{project.period}</p>
                {"stack" in project ? <p className="cv-note">{project.stack}</p> : null}
                <p>{project.text}</p>
              </div>
            ))}
          </Part>

          <Part title="Education">
            {resume.education.map((entry) => (
              <div key={entry.title} className="cv-entry">
                <h3>{entry.title}</h3>
                <p className="cv-when">{entry.period}</p>
                <p className="cv-note">{entry.school}</p>
                {"note" in entry ? <p>{entry.note}</p> : null}
              </div>
            ))}
          </Part>

          <Part title="Training">
            <dl>
              {resume.training.map(([provider, courses]) => (
                <div key={provider}><dt>{provider}</dt><dd>{courses}</dd></div>
              ))}
            </dl>
          </Part>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

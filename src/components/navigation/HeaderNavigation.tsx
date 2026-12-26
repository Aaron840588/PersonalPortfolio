"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  { href: "/#work", label: "Work", id: "work" },
  { href: "/#experience", label: "Experience", id: "experience" },
  { href: "/#skills", label: "Skills", id: "skills" },
  { href: "/resume", label: "Résumé", id: "resume" },
];

export function HeaderNavigation() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (pathname !== "/") {
      return () => window.removeEventListener("scroll", onScroll);
    }

    const sections = ["work", "experience", "skills"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    // Nothing is current above the first section or in the footer, so a section
    // has to give up its place when it leaves, not only when the next one arrives.
    const inView = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) inView.add(target.id);
          else inView.delete(target.id);
        });
        setActive(sections.findLast(({ id }) => inView.has(id))?.id ?? null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      setActive(null);
    };
  }, [pathname]);

  const current = pathname === "/resume" ? "resume" : pathname === "/" ? active : null;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500 ${
        scrolled ? "border-line bg-night/95" : "border-transparent bg-transparent"
      }`}
    >
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Aaron Tagapan, home" className="-ml-2 flex min-h-11 min-w-11 items-center gap-2.5 px-2 font-display text-[1.02rem] font-semibold tracking-tight text-ink">
          <svg aria-hidden="true" viewBox="0 0 23 16" className="h-4 w-auto text-spark" fill="none" stroke="currentColor" strokeWidth="2.6">
            <path d="M1.4 15 6.4 1.6 11.4 15M3.4 10.4h6M11.6 2.4h10.6M16.9 2.4V15" />
          </svg>
          <span className="hidden whitespace-nowrap min-[440px]:inline">Aaron Tagapan</span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
          {links.map((link) => {
            const isActive = current === link.id;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? (link.id === "resume" ? "page" : "location") : undefined}
                className={`relative min-h-11 items-center px-2 text-[0.92rem] transition-colors sm:px-3 ${
                  link.id === "experience" || link.id === "skills" ? "hidden md:inline-flex" : "inline-flex"
                } ${isActive ? "text-ink" : "text-mute hover:text-ink"}`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 bottom-px h-px bg-spark transition-transform duration-300 sm:inset-x-3 ${
                    isActive ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
          <a
            href="mailto:aarontagapan@gmail.com"
            className="tap ml-1 whitespace-nowrap inline-flex h-9 items-center rounded-md border border-line-2 px-2 sm:px-3.5 text-[0.9rem] font-medium text-ink transition-colors hover:border-ink-2"
          >
            Email Aaron
          </a>
        </nav>
      </div>
    </header>
  );
}

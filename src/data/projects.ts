import type {
  FeaturedProject,
  PortfolioProject,
  SupportingProject,
} from "@/types/portfolio"

export const featuredProjects = [
  {
    id: "hh-hub",
    slug: "hh-hub",
    name: "H+H Hub",
    resumeName: "H+H Hub — Operations Management Platform",
    type: "Food-operations prototype",
    kind: "operations-platform",
    lifecycle: "ongoing",
    period: {
      start: "2026",
      end: null,
      label: "2026 – Present",
    },
    featured: true,
    caseStudyHref: "/work/hh-hub",
    statement: {
      text: "A personal prototype connecting production planning, recipe costing, FIFO inventory, wholesale, and consignment workflows.",
      evidence: ["candidate-brief", "repository"],
    },
    summary: {
      text: "A role-aware operations prototype with linked workflows for inventory, costing, purchasing, customer records, and B2B consignment.",
      evidence: ["candidate-brief", "repository"],
    },
    technologies: [
      { name: "Next.js", evidence: ["repository"] },
      { name: "React", evidence: ["repository"] },
      { name: "TypeScript", evidence: ["repository"] },
      { name: "Tailwind CSS", evidence: ["repository"] },
      { name: "FastAPI", evidence: ["repository"] },
      { name: "Python", evidence: ["resume", "repository"] },
      { name: "SQLAlchemy", evidence: ["repository"] },
      { name: "Supabase", evidence: ["resume", "repository"] },
      { name: "PostgreSQL", evidence: ["resume", "repository"] },
      { name: "SQLite", evidence: ["repository"] },
      { name: "IndexedDB", evidence: ["repository"] },
      { name: "Vercel", evidence: ["resume", "repository", "deployment"] },
    ],
    metrics: [

    ],
    repository: {
      href: "https://github.com/Aaron840588/food-operations-erp-demo",
      label: "food-operations-erp-demo",
      visibility: "public",
      defaultBranch: "main",
      primaryLanguage: "TypeScript",
      sourceAvailableForReview: true,
      proprietary: true,
      openSource: false,
      licenseClassification: "Other / NOASSERTION",
      licenseLabel: "Proprietary / not open source",
      evidence: ["repository"],
    },
    demoStatus: {
      availability: "verified-live",
      label: "Original interface · fictional data",
      detail: "Explore the original H+H screens with isolated fictional records. Changes reset on refresh. External account connections and private uploads are unavailable in this public demo.",
      verifiedAt: "2026-12-17",
      evidence: ["deployment"],
    },
    liveDemo: {
      href: "https://food-operations-erp-demo.vercel.app",
      label: "Open H+H demo",
      accessNote: "No login required · Isolated fictional records",
      verifiedAt: "2026-12-17",
      evidence: ["deployment"],
    },
    media: [
      {
        src: "/projects/hh-hub/dashboard.png",
        alt: "H+H Hub public demo, labelled Food Operations, showing the weekly business dashboard with sample net sales, food cost, contribution profit, pending collectibles, and an action center.",
        caption: "Weekly owner dashboard with sample figures and the actions that need attention first.",
        width: 2560,
        height: 1440,
        kind: "interface-screenshot",
        evidence: ["repository"],
      },
      {
        src: "/projects/hh-hub/fifo-inventory.png",
        alt: "H+H Hub inventory screen listing sample ingredient batches with batch codes, available quantities, expiry dates, and health status beside a delivery intake form.",
        caption: "Sample FIFO batches, with expiry dates and a form for logging new deliveries.",
        width: 2560,
        height: 1440,
        kind: "interface-screenshot",
        evidence: ["repository"],
      },
      {
        src: "/projects/hh-hub/consignment.png",
        alt: "H+H Hub consignment screen for a sample cafe, showing one unsettled shipment with its delivery number, value sent, predicted settlement date, and a settle button.",
        caption: "A sample shipment tracked from dispatch to settlement for one retail partner.",
        width: 2560,
        height: 1440,
        kind: "interface-screenshot",
        evidence: ["repository"],
      },
    ],
    caseStudy: {
      operationalContext: {
        text: "The verified application brings production, inventory, costing, purchasing, reseller, consignment, market-event, cleaning, maintenance, and administrative workflows into one role-aware system.",
        evidence: ["repository"],
      },
      problem: {
        text: "Recipes, production, stock, and reseller orders share quantities and business rules, while staff access should exclude owner-only financial information.",
        evidence: ["repository"],
      },
      systemResponse: {
        text: "The prototype combines role checks, recursive costing and production logic, expiry-aware FIFO stock handling, and synthetic demo data in a Next.js and FastAPI application.",
        evidence: ["repository"],
      },
      usersAndRoles: [
        {
          text: "Owner workflows include recipes, costing, financial administration, settings, and broader operational controls.",
          evidence: ["repository"],
        },
        {
          text: "Staff workflows expose day-to-day operational functions while tested endpoints redact restricted financial fields.",
          evidence: ["repository"],
        },
        {
          text: "Demo roles use synthetic records and bounded operations; some administration and configuration mutations are intentionally blocked.",
          evidence: ["repository"],
        },
      ],
      keyWorkflows: [
        {
          text: "Recursive recipe costing and production bill-of-material expansion with circular-reference detection.",
          evidence: ["repository"],
        },
        {
          text: "Production forecasting, production targets, ingredient shopping checklists, scaled recipe sheets, and completion flows.",
          evidence: ["repository"],
        },
        {
          text: "Expiry-aware FIFO ingredient-batch deduction, stock forecasting, warehouses, and an inventory audit ledger.",
          evidence: ["repository"],
        },
        {
          text: "Wholesale ordering, discount tiers, consignment delivery and settlement, and market-event sales and reconciliation.",
          evidence: ["repository"],
        },
        {
          text: "Cleaning checklists, maintenance-asset status, role-aware dashboards, and administrative settings.",
          evidence: ["repository"],
        },
      ],
      responsibilities: [
        {
          text: "Defined the operating workflows and iterated on the prototype with AI-assisted coding tools.",
          evidence: ["candidate-brief", "repository"],
        },
        {
          text: "Reviewed the implementation, tested key workflows, and documented the public deployment issue and demo limits.",
          evidence: ["candidate-brief", "repository", "deployment"],
        },
      ],
      technicalImplementation: [
        {
          text: "Next.js App Router frontend with React, TypeScript, Tailwind CSS, Recharts, and Lucide React.",
          evidence: ["repository"],
        },
        {
          text: "FastAPI backend with Pydantic, SQLAlchemy, PostgreSQL, and SQLite support for local development.",
          evidence: ["repository"],
        },
        {
          text: "Vercel monorepo routing sends API requests to the FastAPI serverless entry and other paths to the Next.js frontend.",
          evidence: ["repository", "deployment"],
        },
        {
          text: "The public demo runs business rules through a FastAPI endpoint with a temporary SQLite workspace. Refreshing the page restores the sample data.",
          evidence: ["repository"],
        },
      ],
      testingAndReliability: [
        {
          text: "The public repository includes dedicated screens for inventory, recipes, production planning, pre-orders, wholesale, consignment, market events, tasks, and timesheets.",
          evidence: ["repository"],
        },
        {
          text: "The repository includes backend tests for authentication, financial validation, permissions, inventory, consignment, and market-event integrity. Test presence does not establish that the deployed service is healthy.",
          evidence: ["repository"],
        },
        {
          text: "The original screens use the existing ERP handlers in an isolated sample workspace. Regression tests cover visitor isolation, staff permissions, connected stock updates and repeat production completion.",
          evidence: ["repository"],
        },
        {
          text: "The public sample creates a separate temporary database for each operation and retains only fictional state in the visitor’s tab. It does not connect to a private production database.",
          evidence: ["deployment"],
        },
      ],
      challengesAndTradeoffs: [
        {
          text: "Financial mutations are deliberately excluded from generic offline replay to reduce duplicate-submission risk.",
          evidence: ["repository"],
        },
        {
          text: "Owner and staff sample views demonstrate the original role-aware interface. All records are fictional; no real account access or payment processing is provided.",
          evidence: ["repository"],
        },
        {
          text: "Using the original handlers preserves connected business rules, while temporary sample state keeps visitors separate. Google Sheets credentials, push delivery and private uploads are deliberately outside the public demo.",
          evidence: ["deployment"],
        },
      ],
      lessonsLearned: [
        {
          text: "I learned that recursive business structures need explicit circular-reference protection and reusable calculations, not only a visually connected interface.",
          evidence: ["repository"],
        },
        {
          text: "I learned to use different offline rules for replayable operational writes and financial mutations that could create duplicate submissions.",
          evidence: ["repository"],
        },
        {
          text: "I found that a credible portfolio sandbox needs synthetic records, bounded operations, visible role boundaries, and tests that prove redaction behavior.",
          evidence: ["repository"],
        },
      ],
      contentWarnings: [
        {
          text: "These screenshots show a local copy of the demo with sample data. Six checks passed on the live sandbox on December 17, 2026. They covered navigation, task updates, wholesale invoicing and stock changes, mobile navigation, exports, and the preorder catalog.",
          evidence: ["repository", "deployment"],
        },
      ],
    },
    evidence: [
      {
        id: "portfolio-brief",
        kind: "candidate-brief",
        label: "Candidate-provided portfolio brief",
        verifiedAt: "2026-07-17",
      },
      {
        id: "latest-resume",
        kind: "resume",
        label: "Aaron Tagapan resume",
        verifiedAt: "2026-07-18",
      },
      {
        id: "hh-public-repository",
        kind: "repository",
        label: "Aaron840588/food-operations-erp-demo",
        href: "https://github.com/Aaron840588/food-operations-erp-demo",
        verifiedAt: "2026-12-17",
      },
      {
        id: "hh-public-deployment",
        kind: "deployment",
        label: "Food Operations ERP public deployment",
        href: "https://food-operations-erp-demo.vercel.app",
        verifiedAt: "2026-12-17",
        note: "Six browser checks passed against the public sandbox on December 17, 2026.",
      },
    ],
  },
  {
    id: "pet-care-crm",
    slug: "pet-care-crm",
    name: "Pet-Care CRM",
    resumeName: "Cloud Business Management Platform",
    type: "Pet-care operations prototype",
    kind: "business-management-platform",
    lifecycle: "not-specified",
    period: {
      start: "2026",
      end: "2026",
      label: "2026",
    },
    featured: true,
    caseStudyHref: "/work/pet-care-crm",
    statement: {
      text: "A personal prototype connecting client and pet records with scheduling, key handovers, billing, errands, and visit reports.",
      evidence: ["candidate-brief", "repository"],
    },
    summary: {
      text: "A responsive operations CRM prototype with client and pet records, scheduling, billing, key handovers, earnings summaries, errands, and visit report cards.",
      evidence: ["candidate-brief", "repository"],
    },
    technologies: [
      { name: "React", evidence: ["resume", "repository"] },
      { name: "Vite", evidence: ["resume", "repository"] },
      { name: "JavaScript", evidence: ["resume", "repository"] },
      { name: "Responsive CSS", evidence: ["repository"] },
      { name: "Firebase", evidence: ["resume", "repository"] },
      { name: "Firestore", evidence: ["resume", "repository"] },
      { name: "Firebase Authentication", evidence: ["repository"] },
      { name: "html-to-image", evidence: ["repository"] },
      { name: "Progressive Web App files", evidence: ["repository"] },
      { name: "Vercel", evidence: ["resume", "deployment"] },
    ],
    metrics: [
      { value: "11", label: "verified application views", evidence: ["repository"] },

    ],
    repository: {
      href: "https://github.com/Aaron840588/pet-care-crm-demo",
      label: "pet-care-crm-demo",
      visibility: "public",
      defaultBranch: "master",
      primaryLanguage: "JavaScript",
      sourceAvailableForReview: true,
      proprietary: true,
      openSource: false,
      licenseClassification: "Other / NOASSERTION",
      licenseLabel: "Proprietary / not open source",
      evidence: ["repository"],
    },
    demoStatus: {
      availability: "verified-live",
      label: "Live public demo",
      detail: "Explore fictional clients, scheduling, billing, and visit reports without an account. Core demo records reset when you refresh the page.",
      verifiedAt: "2026-12-17",
      evidence: ["deployment"],
    },
    liveDemo: {
      href: "https://pet-care-crm-demo.vercel.app",
      label: "Open live demo",
      accessNote: "No login required · Uses synthetic demo records",
      verifiedAt: "2026-12-17",
      evidence: ["deployment"],
    },
    media: [
      {
        src: "/projects/pet-care-crm/dashboard.png",
        alt: "Pet-Care CRM public demo dashboard with two sample visits today, unpaid balance, pending keys, the next visit, and a booking calendar.",
        caption: "Daily workspace showing the next visit, unpaid balances, and keys to collect.",
        width: 2560,
        height: 1440,
        kind: "interface-screenshot",
        evidence: ["deployment"],
      },
      {
        src: "/projects/pet-care-crm/clients.png",
        alt: "Pet-Care CRM client directory with three fictional clients, their pets, booking totals, earnings, and key status.",
        caption: "Fictional clients with their pets, booking totals, and key status in one place.",
        width: 2560,
        height: 1440,
        kind: "interface-screenshot",
        evidence: ["deployment"],
      },
      {
        src: "/projects/pet-care-crm/invoice-builder.png",
        alt: "Pet-Care CRM invoice builder on a phone, filled from a sample booking, with print, save, and share actions.",
        caption: "Mobile invoice builder that fills itself in from a booking.",
        width: 860,
        height: 1520,
        kind: "interface-screenshot",
        evidence: ["deployment"],
      },
    ],
    caseStudy: {
      operationalContext: {
        text: "The application supports a solo pet-care operator managing clients, pets, visits, keys, errands, invoices, earnings, and customer-facing updates from desktop and mobile views.",
        evidence: ["repository"],
      },
      problem: {
        text: "Daily pet-care work requires client, pet, visit, key, billing, and communication records to stay connected across scheduling and service delivery.",
        evidence: ["repository"],
      },
      systemResponse: {
        text: "The prototype connects these workflows in a responsive React app. Its public demo uses synthetic in-memory records; Firebase authentication and Firestore are reserved for non-demo deployments.",
        evidence: ["repository", "deployment"],
      },
      usersAndRoles: [
        {
          text: "The primary workflow is organized for a solo pet-care operator managing service delivery and administration.",
          evidence: ["repository"],
        },
        {
          text: "Public visitors enter a one-click demo that uses seeded in-memory records and bypasses Firebase initialization.",
          evidence: ["repository", "deployment"],
        },
        {
          text: "Non-demo deployments have a Firebase email/password authentication path and Firestore synchronization code.",
          evidence: ["repository"],
        },
      ],
      keyWorkflows: [
        { text: "Client and pet profiles with care notes, medications, and key status.", evidence: ["repository"] },
        { text: "Single- and multi-day visit scheduling with services, charges, discounts, and calendar export.", evidence: ["repository"] },
        { text: "Key handover tracking across pending, received, returned, and no-key states.", evidence: ["repository"] },
        { text: "Booking and errand import into invoice creation, payment state, tips, and balance tracking.", evidence: ["repository"] },
        { text: "Earnings summaries and monthly or client breakdowns.", evidence: ["repository"] },
        { text: "Visit report cards with task, condition, mood, photo, PNG save, and share workflows.", evidence: ["repository"] },
      ],
      responsibilities: [
        {
          text: "Mapped the scheduling, billing, client-record, and key-handling workflows for a solo pet-care operator.",
          evidence: ["candidate-brief", "repository"],
        },
        {
          text: "Used AI-assisted coding tools to iterate on a responsive React application.",
          evidence: ["candidate-brief", "repository"],
        },
        {
          text: "Tested key paths and prepared a synthetic public demo that bypasses Firebase initialization.",
          evidence: ["candidate-brief", "repository", "deployment"],
        },
      ],
      technicalImplementation: [
        {
          text: "React 19 and Vite 8 single-page application using JavaScript, responsive CSS, lazy-loaded views, and Lucide React.",
          evidence: ["repository"],
        },
        {
          text: "Firebase 12 Firestore and Authentication code supports non-demo deployments with persistent Firestore local cache.",
          evidence: ["repository"],
        },
        {
          text: "html-to-image supports invoice and report-card PNG capture with Web Share or download fallback.",
          evidence: ["repository"],
        },
        {
          text: "PWA manifest, icons, and service-worker files are present; the public demo deliberately disables service-worker registration and notifications.",
          evidence: ["repository"],
        },
      ],
      testingAndReliability: [
        {
          text: "On December 23, 2026, the current release passed lint, a dependency audit, a production build, 16 Node tests, and 23 browser tests, including accessibility scans of every screen on desktop and mobile.",
          evidence: ["repository"],
        },
        {
          text: "Helper tests exercise business rules separately from the interface; browser checks are also needed to verify complete workflows.",
          evidence: ["repository"],
        },
        {
          text: "The public repository includes Node tests for booking order, scheduling, invoice-balance filtering, HTML escaping, calendar export, key tracking, and own-pet behavior.",
          evidence: ["repository"],
        },
        {
          text: "The previous release passed all 18 browser checks against the live demo on December 17, 2026. Nine scenarios ran in desktop Chromium and again at a mobile viewport, covering bookings, client records, invoices, report downloads, and more.",
          evidence: ["deployment"],
        },
      ],
      challengesAndTradeoffs: [
        {
          text: "Records and custom service settings reset on refresh so visitors can experiment with fictional data.",
          evidence: ["repository"],
        },
        {
          text: "The public demo disables service-worker and Firebase offline behavior to keep the portfolio sandbox isolated.",
          evidence: ["repository"],
        },
        {
          text: "Local build and helper tests are separate from browser checks. A successful build does not establish that every operational workflow is correct.",
          evidence: ["repository"],
        },
      ],
      lessonsLearned: [
        {
          text: "I learned that public portfolio demos are safer when synthetic in-memory state is separated from production authentication and database initialization.",
          evidence: ["repository"],
        },
        {
          text: "I found that scheduling, billing, key tracking, and visit reporting become more useful when they share the same client and service context.",
          evidence: ["repository"],
        },
        {
          text: "I learned to keep mobile workflows focused and make outputs easy to share because service work happens away from a desk.",
          evidence: ["repository"],
        },
      ],
      contentWarnings: [
        {
          text: "Pet-Care CRM is a portfolio display label, not a verified legal business or client identity. The screens shown here use fictional public-demo data and were reviewed on July 18, 2026.",
          evidence: ["repository"],
        },
      ],
    },
    evidence: [
      {
        id: "portfolio-brief",
        kind: "candidate-brief",
        label: "Candidate-provided portfolio brief",
        verifiedAt: "2026-07-17",
      },
      {
        id: "latest-resume",
        kind: "resume",
        label: "Aaron Tagapan resume",
        verifiedAt: "2026-07-15",
      },
      {
        id: "pet-crm-public-repository",
        kind: "repository",
        label: "Aaron840588/pet-care-crm-demo",
        href: "https://github.com/Aaron840588/pet-care-crm-demo",
        verifiedAt: "2026-12-17",
      },
      {
        id: "pet-crm-public-deployment",
        kind: "deployment",
        label: "Pet Care CRM public demo",
        href: "https://pet-care-crm-demo.vercel.app",
        verifiedAt: "2026-12-17",
        note: "All 18 desktop and mobile Chromium checks passed against the public demo on December 17, 2026.",
      },
    ],
  },
] as const satisfies readonly FeaturedProject[]

export const additionalProjects = [
  {
    id: "ai-automation-workflow-suite",
    slug: "ai-automation-workflow-suite",
    name: "AI Automation & Workflow Suite",
    resumeName: "AI Automation & Workflow Suite",
    type: "AI workflow automation project",
    kind: "automation-suite",
    lifecycle: "completed",
    period: { start: "2026", end: "2026", label: "2026" },
    featured: false,
    caseStudyHref: undefined,
    statement: {
      text: "A personal AI-workflow experiment covering structured data extraction, transcription processing, natural-language understanding, and business automation.",
      evidence: ["candidate-brief", "resume"],
    },
    summary: {
      text: "Explored with Python, Google ADK, Gemini API, and MCP.",
      evidence: ["candidate-brief", "resume"],
    },
    technologies: [
      { name: "Python", evidence: ["resume"] },
      { name: "Google ADK", evidence: ["resume"] },
      { name: "Gemini API", evidence: ["resume"] },
      { name: "Model Context Protocol (MCP)", evidence: ["resume"] },
    ],
    metrics: [],
    repository: undefined,
    demoStatus: {
      availability: "not-provided",
      label: "No public demo listed",
      detail: "The resume provides no repository or deployment URL for this project.",
      evidence: ["resume"],
    },
    liveDemo: undefined,
    media: [],
    caseStudy: undefined,
    evidence: [
      {
        id: "portfolio-brief",
        kind: "candidate-brief",
        label: "Candidate-provided portfolio brief",
        verifiedAt: "2026-07-17",
      },
      { id: "latest-resume", kind: "resume", label: "Aaron Tagapan resume", verifiedAt: "2026-07-15" },
    ],
  },
  {
    id: "kapit-bisig-ok-calamba",
    slug: "kapit-bisig-ok-calamba",
    name: "Kapit-Bisig / OK! Calamba",
    resumeName: "Kapit-Bisig / OK! Calamba – Capstone volunteer platform",
    type: "Capstone volunteer platform",
    kind: "capstone",
    lifecycle: "completed",
    period: { start: "2024", end: "2026", label: "2024 – 2026" },
    featured: false,
    caseStudyHref: undefined,
    statement: {
      text: "An LGU volunteer-management capstone centered on systems analysis, event workflows, and functional documentation.",
      evidence: ["resume"],
    },
    summary: {
      text: "Led systems analysis, event workflows, and functional documentation while collaborating with the development team throughout planning.",
      evidence: ["resume"],
    },
    technologies: [
      { name: "Laravel/PHP", evidence: ["resume"] },
      { name: "SQLite", evidence: ["resume"] },
      { name: "Blade", evidence: ["resume"] },
      { name: "Bootstrap 5", evidence: ["resume"] },
    ],
    metrics: [],
    repository: undefined,
    demoStatus: {
      availability: "not-provided",
      label: "No public demo listed",
      detail: "The resume provides no repository or deployment URL for this capstone.",
      evidence: ["resume"],
    },
    liveDemo: undefined,
    media: [],
    caseStudy: undefined,
    evidence: [
      { id: "latest-resume", kind: "resume", label: "Aaron Tagapan resume", verifiedAt: "2026-07-15" },
    ],
  },
] as const satisfies readonly SupportingProject[]

export const projects = [
  ...featuredProjects,
  ...additionalProjects,
] as const satisfies readonly PortfolioProject[]

export const hhHubProject = featuredProjects[0]
export const petCareCrmProject = featuredProjects[1]

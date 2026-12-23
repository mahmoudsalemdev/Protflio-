import { DEFAULT_BRAND_MARK } from "./brand-mark";

export const iconOptions = ["Layers3", "Braces", "Sparkles", "Code2", "BriefcaseBusiness", "Mail", "ArrowUpRight"] as const;
export type IconName = (typeof iconOptions)[number];

export const themeOptions = ["blue", "violet", "teal", "sand"] as const;
export type ThemeName = (typeof themeOptions)[number];

export type NavItem = { label: string; href: string };
export type ServiceItem = { icon: IconName; title: string; description: string };
export type ProjectItem = {
  title: string;
  /** What it is, in plain words, e.g. "A system to run a small pharmacy". */
  category: string;
  /** Where people use it, e.g. "Website" or "Mobile app". */
  platform: string;
  /** Technologies, shown only in the collapsed "for developers" part. */
  stack: string;
  /** The problem it solves, written for someone who does not code. */
  description: string;
  /** Who it is for. */
  audience: string;
  /** What people can do with it, one short line each. */
  highlights: string[];
  /** What Mahmoud did on it. */
  role: string;
  href: string;
  theme: ThemeName;
  /** Cover image path, e.g. /work/masaq.jpg. Empty shows a typographic card. */
  image: string;
};
export type ExperienceItem = {
  organization: string;
  role: string;
  period: string;
  duration: string;
  summary: string;
  contribution: string;
};
export type SocialItem = { icon: IconName; label: string; href: string };

export type SiteContent = {
  site: {
    name: string;
    role: string;
    title: string;
    description: string;
    canonical: string;
    email: string;
    cvHref: string;
    brandMark: string;
    portrait: string;
    portraitAlt: string;
  };
  navigation: NavItem[];
  hero: {
    eyebrow: string;
    titleLines: string[];
    titleAccent: string;
    description: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    cvLabel: string;
  };
  about: {
    paragraphs: string[];
    techList: string[];
  };
  services: {
    heading: string;
    items: ServiceItem[];
  };
  projects: {
    heading: string;
    intro: string;
    /** Content version, so saved content from before a rewrite can be upgraded. */
    version: number;
    items: ProjectItem[];
  };
  experience: {
    heading: string;
    items: ExperienceItem[];
  };
  contact: {
    eyebrow: string;
    heading: string;
    headingAccent: string;
    note: string;
    emailLabel: string;
    email: string;
    socials: SocialItem[];
  };
};

/** Bump when the built-in projects change in a way saved content should pick up. */
export const PROJECTS_VERSION = 2;

export const defaultContent: SiteContent = {
  site: {
    name: "Mahmoud Salem",
    role: "Full-stack developer",
    title: "Mahmoud Salem | Full-stack Developer",
    description:
      "Full-stack developer building web applications with Next.js and Node.js, using Codex and Claude for planning, debugging, and code review.",
    canonical: "https://mahmoudsalem.dev/",
    email: "mahmoudsalem3321@gmail.com",
    cvHref: "/Mahmoud_Salem_CV.pdf",
    brandMark: DEFAULT_BRAND_MARK,
    portrait: "/mahmoud-salem.png",
    portraitAlt: "Mahmoud Salem",
  },
  navigation: [
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "Work", href: "#projects" },
    { label: "Experience", href: "#experience" },
    { label: "Contact", href: "#contact" },
  ],
  hero: {
    eyebrow: "Full-stack developer",
    titleLines: ["Mahmoud", "Salem"],
    titleAccent: ".",
    description:
      "I build web applications with Next.js and Node.js, connecting responsive interfaces to APIs and databases.",
    primaryLabel: "View my work",
    primaryHref: "#projects",
    secondaryLabel: "Get in touch",
    secondaryHref: "#contact",
    cvLabel: "View CV",
  },
  about: {
    paragraphs: [
      "I build the frontend and backend of web applications, from responsive pages to the services and databases behind them.",
      "I use Codex and Claude to support planning, implementation, debugging, and code review.",
    ],
    techList: ["Next.js", "Node.js", "React", "TypeScript", "Flutter", "API Integration"],
  },
  services: {
    heading: "Services",
    items: [
      {
        icon: "Layers3",
        title: "Full-stack development",
        description:
          "Responsive web applications with Next.js and Node.js, from the interface to authentication and database integration.",
      },
      {
        icon: "Braces",
        title: "APIs & integrations",
        description:
          "Node.js APIs that connect web applications to databases, backend services, and third-party tools.",
      },
      {
        icon: "Sparkles",
        title: "AI-assisted development",
        description:
          "Planning, debugging, and reviewing code with Codex and Claude, then testing the final result by hand.",
      },
    ],
  },
  projects: {
    heading: "Selected work",
    version: PROJECTS_VERSION,
    intro:
      "Real products for schools, clinics, shops and teams. Open any project to see what it does, who it helps, and try it yourself.",
    items: [
      {
        title: "Unsur",
        category: "An interactive chemistry website",
        platform: "Website",
        stack: "Next.js · TypeScript · Express · PostgreSQL",
        description:
          "A modern periodic table that makes chemistry easier to learn. Instead of memorising a printed chart, students explore all 118 elements, see how they behave, and test what they know.",
        audience: "Students, teachers and anyone curious about chemistry, in Arabic or English.",
        highlights: [
          "Look up any element in Arabic or English",
          "Compare two elements side by side",
          "See how elements change with temperature",
          "Work out a compound's weight automatically",
          "Test yourself with a built-in quiz",
        ],
        role: "Designed and built the whole website, from the screens to the data behind them.",
        href: "https://unsur.mahmoudsalem.dev",
        image: "/work/unsur.jpg",
        theme: "blue",
      },
      {
        title: "Pharmacy",
        category: "A system to run a small pharmacy",
        platform: "Phone & web app",
        stack: "Next.js · TypeScript · Express · PostgreSQL · PWA",
        description:
          "Everything a small pharmacy tracks day to day, on the phone in your pocket: what is on the shelves, what was sold, and which customers owe what. No more notebooks.",
        audience: "Pharmacy owners and staff who still track stock and sales on paper.",
        highlights: [
          "Know how much of every medicine is left",
          "Record a sale in seconds, with the price kept on each receipt",
          "Keep accounts for regular customers",
          "Find a medicine in Arabic even when it is spelled differently",
          "Install it on a phone like a normal app",
        ],
        role: "Built the full system: the app the staff use and the database behind it.",
        href: "https://github.com/mahmoudsalemdev/pharmacy-frontend",
        image: "/work/pharmacy.jpg",
        theme: "teal",
      },
      {
        title: "Masaq",
        category: "An Arabic learning platform",
        platform: "Website",
        stack: "Next.js · TypeScript · Node.js · PostgreSQL",
        description:
          "One home for courses and study materials, designed right to left for Arabic readers. Learners browse, save what they like, and pick up where they left off.",
        audience: "Arabic-speaking learners who want courses and resources in one place.",
        highlights: [
          "Browse courses and learning materials in Arabic",
          "Sign up with a verified account",
          "Save resources to come back to later",
          "Admins add and update content without a developer",
        ],
        role: "Built the whole platform: the website and the system that runs it.",
        href: "https://github.com/MahmoudSalem322/masaq",
        image: "/work/masaq.jpg",
        theme: "sand",
      },
      {
        title: "Masar Platform",
        category: "A system to manage organisations and NGOs",
        platform: "Web app",
        stack: "React · TypeScript · Vite",
        description:
          "One place to run an organisation's daily work: staff, tasks, operations and reports, instead of scattered spreadsheets and group chats.",
        audience: "Institutions and non-profits that manage teams, tasks and reporting.",
        highlights: [
          "Manage employees and their roles",
          "Assign tasks and follow them up",
          "Organise day-to-day operations",
          "See reports at a glance",
        ],
        role: "Built the screens people use, as part of a development team.",
        href: "https://masartesting.vercel.app/",
        image: "/work/masar.jpg",
        theme: "blue",
      },
      {
        title: "Workflow Nets",
        category: "An online workspace for teams",
        platform: "Web app",
        stack: "Next.js · TypeScript · Tailwind CSS",
        description:
          "A single workspace where a team plans projects, talks, meets on video and bills clients, without jumping between five different tools.",
        audience: "Companies and agile teams that want projects, clients and communication in one place.",
        highlights: [
          "Plan projects and track tasks",
          "Manage clients and send invoices",
          "Chat with the team",
          "Hold video meetings",
        ],
        role: "Build and improve the screens the team uses every day, as a frontend developer.",
        href: "https://www.workflownets.com/",
        image: "/work/workflow.jpg",
        theme: "violet",
      },
      {
        title: "Shifa",
        category: "A healthcare platform",
        platform: "Website",
        stack: "Next.js · React · JavaScript",
        description:
          "Connects patients with healthcare providers, so getting care takes fewer phone calls and less waiting.",
        audience: "Patients, and the doctors, pharmacies and donors who help them.",
        highlights: [
          "Book appointments with healthcare providers",
          "Request medicines",
          "Keep prescriptions in one place",
          "Support patients through donations",
        ],
        role: "Built the website's screens and the experience patients go through.",
        href: "https://github.com/MahmoudSalem322/Shifa-v1",
        image: "/work/shifa.jpg",
        theme: "teal",
      },
      {
        title: "Qabas",
        category: "A personal study app",
        platform: "Android app & website",
        stack: "Flutter · Dart · Riverpod",
        description:
          "A study planner that keeps working without internet. Courses, notes and reminders live together, and you can see how far you have come.",
        audience: "Students and self-learners who want to organise what they study.",
        highlights: [
          "Organise courses and lessons",
          "Write neat, formatted notes",
          "Get study reminders",
          "Track your progress",
          "Works offline, in Arabic and English",
        ],
        role: "Designed and built the app for Android and the web.",
        href: "https://github.com/MahmoudSalem322/personal_learning_os",
        image: "/work/qabas.jpg",
        theme: "blue",
      },
      {
        title: "Islamic Companion App",
        category: "An everyday Islamic app",
        platform: "Mobile app",
        stack: "Flutter · Dart · Drift",
        description:
          "Quran, prayer times and daily adhkar in one simple Arabic app, and it keeps working without an internet connection.",
        audience: "Muslims who want their daily worship tools in one place.",
        highlights: [
          "Read the Quran with tafsir",
          "Daily adhkar",
          "Prayer times with reminders",
          "Find the qibla direction",
        ],
        role: "Designed and built the whole app.",
        href: "https://github.com/MahmoudSalem322/hadeel-app",
        image: "/work/islamic-companion.jpg",
        theme: "teal",
      },
    ],
  },
  experience: {
    heading: "Experience",
    items: [
      {
        organization: "TAQAT Academy · CodeMap",
        role: "Codemap Accelerator Trainee",
        period: "Nov 2026 – Mar 2027",
        duration: "5 months",
        summary:
          "Currently enrolled in Codemap Accelerator, an advanced training program building on the CodeMap track through hands-on project work.",
        contribution:
          "Developing full-stack features and practicing maintainable code, Git workflows, and AI-assisted development with a mentored cohort.",
      },
      {
        organization: "Workflow",
        role: "Frontend Developer",
        period: "Jul 2026 – Present",
        duration: "",
        summary:
          "Build and maintain responsive features for a SaaS workspace used by agile teams.",
        contribution:
          "Integrate interfaces built with Next.js, TypeScript, and Tailwind CSS with backend services and collaborate through GitHub and Vercel.",
      },
      {
        organization: "TAQAT Academy",
        role: "Co-Mentor, CodeMap Program",
        period: "Jul 2026 – Nov 2026",
        duration: "5 months",
        summary:
          "Supported the lead mentor and coached trainees on clean, maintainable code and applying the software development lifecycle to real projects.",
        contribution:
          "Helped trainees use AI development tools responsibly to improve productivity and code quality.",
      },
      {
        organization: "TAQAT Academy · CodeMap Program",
        role: "Frontend Developer (Trainee)",
        period: "May – Aug 2026",
        duration: "",
        summary:
          "Took ownership of the Next.js frontend for Masar, a management platform for institutions and NGOs, as part of a mentored development team.",
        contribution: "Collaborated with teammates using Git, GitHub, and Vercel.",
      },
    ],
  },
  contact: {
    eyebrow: "Contact",
    heading: "Have a project in mind",
    headingAccent: "?",
    note: "I’m open to freelance work and collaborations. Send a message and I’ll get back to you within a day.",
    emailLabel: "Email me at",
    email: "mahmoudsalem3321@gmail.com",
    socials: [
      { icon: "Code2", label: "GitHub", href: "https://github.com/MahmoudSalem322" },
      {
        icon: "BriefcaseBusiness",
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/mahmoud-salem-052495419",
      },
    ],
  },
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function strings(value: unknown, fallback: string[]): string[] {
  const list = asArray(value).filter((item): item is string => typeof item === "string");
  return list.length > 0 ? list : fallback;
}

function icon(value: unknown, fallback: IconName): IconName {
  return iconOptions.includes(value as IconName) ? (value as IconName) : fallback;
}

function theme(value: unknown, fallback: ThemeName): ThemeName {
  return themeOptions.includes(value as ThemeName) ? (value as ThemeName) : fallback;
}

function navItems(value: unknown, fallback: NavItem[]): NavItem[] {
  const list = asArray(value).map(asRecord);
  return list.length > 0
    ? list.map((item, index) => ({
        label: str(item.label, fallback[index]?.label ?? `Link ${index + 1}`),
        href: str(item.href, fallback[index]?.href ?? "#"),
      }))
    : fallback;
}

function serviceItems(value: unknown, fallback: ServiceItem[]): ServiceItem[] {
  const list = asArray(value).map(asRecord);
  return list.length > 0
    ? list.map((item, index) => ({
        icon: icon(item.icon, fallback[index]?.icon ?? "Layers3"),
        title: str(item.title, fallback[index]?.title ?? "Service"),
        description: str(item.description, fallback[index]?.description ?? ""),
      }))
    : fallback;
}

function defaultProject(title: string): ProjectItem | undefined {
  return defaultContent.projects.items.find((item) => item.title === title);
}

/**
 * Project wording used before version 2. Saved content that still has it word
 * for word was never edited, so it gets the client-friendly wording instead.
 */
const LEGACY_PROJECT_TEXT: Record<string, { category: string; description: string }> = {
  "Unsur": {
    category: "Interactive periodic table",
    description:
      "All 118 elements in Arabic and English, with search, temperature and trend views, element compare, a molar mass calculator, a discovery timeline, and a quiz.",
  },
  "Pharmacy": {
    category: "Pharmacy management",
    description:
      "A mobile-first PWA for running a small pharmacy: categorized inventory, sales that keep a price snapshot per line, customer accounts, and Arabic search that matches across spelling variants like أ/ا and ة/ه.",
  },
  "Masaq": {
    category: "Education platform",
    description:
      "An Arabic RTL platform for exploring courses and learning resources, with verified accounts, saved resources, and admin-managed content backed by a Node.js API.",
  },
  "Masar Platform": {
    category: "Institution management",
    description:
      "A showcase for a modular platform covering operations, employees, tasks, and reporting.",
  },
  "Workflow Nets": {
    category: "Team collaboration",
    description:
      "Frontend development for a workspace with projects, tasks, clients, invoices, chat, and video meetings.",
  },
  "Shifa": {
    category: "Healthcare",
    description:
      "A platform connecting patients with healthcare providers for appointments, medicine requests, donations, and prescriptions.",
  },
  "Qabas": {
    category: "Education",
    description:
      "An offline-first learning workspace for web and Android with courses, Markdown notes, reminders, and progress tracking in Arabic and English.",
  },
  "Islamic Companion App": {
    category: "Mobile app",
    description:
      "An Arabic offline-first app for Quran reading, tafsir, adhkar, prayer times, qibla, and reminders.",
  },
};

/**
 * Brings projects saved before version 2 up to date: untouched old wording is
 * replaced, and built-in projects the save never had (like Unsur) are added in
 * their usual place. Anything edited by hand is kept as it is.
 */
function upgradeLegacyProjects(items: ProjectItem[]): ProjectItem[] {
  const upgraded = items.map((item) => {
    const legacy = LEGACY_PROJECT_TEXT[item.title];
    const current = defaultProject(item.title);
    if (!legacy || !current) return item;
    return {
      ...item,
      category: item.category === legacy.category ? current.category : item.category,
      description: item.description === legacy.description ? current.description : item.description,
    };
  });
  defaultContent.projects.items.forEach((project, index) => {
    if (!upgraded.some((item) => item.title === project.title)) {
      upgraded.splice(Math.min(index, upgraded.length), 0, project);
    }
  });
  return upgraded;
}

function projectItems(value: unknown, fallback: ProjectItem[]): ProjectItem[] {
  const list = asArray(value).map(asRecord);
  return list.length > 0
    ? list.map((item, index) => {
        // Fields added later fall back to the built-in project with the same title.
        const known = defaultProject(str(item.title));
        const highlights = asArray(item.highlights)
          .filter((line): line is string => typeof line === "string")
          .map((line) => line.trim())
          .filter(Boolean);
        return {
          title: str(item.title, fallback[index]?.title ?? "Project"),
          category: str(item.category, fallback[index]?.category ?? ""),
          platform: str(item.platform, known?.platform ?? ""),
          stack: str(item.stack, fallback[index]?.stack ?? ""),
          description: str(item.description, fallback[index]?.description ?? ""),
          audience: str(item.audience, known?.audience ?? ""),
          highlights: Array.isArray(item.highlights) ? highlights : (known?.highlights ?? []),
          role: str(item.role, known?.role ?? ""),
          href: str(item.href, fallback[index]?.href ?? ""),
          theme: theme(item.theme, fallback[index]?.theme ?? "blue"),
          image: str(item.image, known?.image ?? ""),
        };
      })
    : fallback;
}

function experienceItems(value: unknown, fallback: ExperienceItem[]): ExperienceItem[] {
  const list = asArray(value).map(asRecord);
  return list.length > 0
    ? list.map((item, index) => ({
        organization: str(item.organization, fallback[index]?.organization ?? ""),
        role: str(item.role, fallback[index]?.role ?? "Role"),
        period: str(item.period, fallback[index]?.period ?? ""),
        duration: str(item.duration, fallback[index]?.duration ?? ""),
        summary: str(item.summary, fallback[index]?.summary ?? ""),
        contribution: str(item.contribution, fallback[index]?.contribution ?? ""),
      }))
    : fallback;
}

function socialItems(value: unknown, fallback: SocialItem[]): SocialItem[] {
  const list = asArray(value).map(asRecord);
  return list.length > 0
    ? list.map((item, index) => ({
        icon: icon(item.icon, fallback[index]?.icon ?? "Code2"),
        label: str(item.label, fallback[index]?.label ?? "Profile"),
        href: str(item.href, fallback[index]?.href ?? "#"),
      }))
    : fallback;
}

function savedProjectsVersion(projects: Record<string, unknown>): number {
  return typeof projects.version === "number" ? projects.version : 1;
}

export function normalizeContent(value: unknown): SiteContent {
  const input = asRecord(value);
  const site = asRecord(input.site);
  const hero = asRecord(input.hero);
  const about = asRecord(input.about);
  const services = asRecord(input.services);
  const projects = asRecord(input.projects);
  const experience = asRecord(input.experience);
  const contact = asRecord(input.contact);
  const base = defaultContent;

  return {
    site: {
      name: str(site.name, base.site.name),
      role: str(site.role, base.site.role),
      title: str(site.title, base.site.title),
      description: str(site.description, base.site.description),
      canonical: str(site.canonical, base.site.canonical),
      email: str(site.email, base.site.email),
      cvHref: str(site.cvHref, base.site.cvHref),
      brandMark: str(site.brandMark, base.site.brandMark),
      portrait: str(site.portrait, base.site.portrait),
      portraitAlt: str(site.portraitAlt, base.site.portraitAlt),
    },
    navigation: navItems(input.navigation, base.navigation),
    hero: {
      eyebrow: str(hero.eyebrow, base.hero.eyebrow),
      titleLines: strings(hero.titleLines, base.hero.titleLines),
      titleAccent: str(hero.titleAccent, base.hero.titleAccent),
      description: str(hero.description, base.hero.description),
      primaryLabel: str(hero.primaryLabel, base.hero.primaryLabel),
      primaryHref: str(hero.primaryHref, base.hero.primaryHref),
      secondaryLabel: str(hero.secondaryLabel, base.hero.secondaryLabel),
      secondaryHref: str(hero.secondaryHref, base.hero.secondaryHref),
      cvLabel: str(hero.cvLabel, base.hero.cvLabel),
    },
    about: {
      paragraphs: strings(about.paragraphs, base.about.paragraphs),
      techList: strings(about.techList, base.about.techList),
    },
    services: {
      heading: str(services.heading, base.services.heading),
      items: serviceItems(services.items, base.services.items),
    },
    projects: {
      heading: str(projects.heading, base.projects.heading),
      intro: str(projects.intro, base.projects.intro),
      version: PROJECTS_VERSION,
      items: savedProjectsVersion(projects) < 2 && asArray(projects.items).length > 0
        ? upgradeLegacyProjects(projectItems(projects.items, base.projects.items))
        : projectItems(projects.items, base.projects.items),
    },
    experience: {
      heading: str(experience.heading, base.experience.heading),
      items: experienceItems(experience.items, base.experience.items),
    },
    contact: {
      eyebrow: str(contact.eyebrow, base.contact.eyebrow),
      heading: str(contact.heading, base.contact.heading),
      headingAccent: str(contact.headingAccent, base.contact.headingAccent),
      note: str(contact.note, base.contact.note),
      emailLabel: str(contact.emailLabel, base.contact.emailLabel),
      email: str(contact.email, base.contact.email),
      socials: socialItems(contact.socials, base.contact.socials),
    },
  };
}

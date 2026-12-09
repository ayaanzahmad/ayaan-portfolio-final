export interface Project {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  category: "Software" | "Systems" | "Operations";
  /** My role on the work, in my words. */
  role: string;
  period: string;
  /** One sentence, first person: what I do here. */
  description: string;
  /** What I actually did. Shown on the card panel and the project page. */
  highlights: string[];
  tech: string[];
  keyAchievement?: string;
  link?: string;
  linkLabel?: string;
  /** Card artwork. */
  art: string;
  /** "logo" art is a brand mark on its own colour; "illustration" fills the card. */
  artKind: "logo" | "illustration";
  /** Live animation drawn over `artBase` in the gallery (desktop and mobile). */
  motion?: "cisco" | "dynamo" | "jarvis" | "home";
  /** The artwork with its moving parts removed, for `motion` to draw onto. */
  artBase?: string;
  artBackground?: string;
}

export const projects: Project[] = [
  {
    id: "04",
    motion: "cisco",
    artBase: "/cards/cisco-lab-base.webp",
    number: "01",
    title: "The Cisco lab",
    subtitle: "Self-hosted LLM inference & infrastructure",
    category: "Systems",
    role: "Builder & systems administrator",
    period: "March 2022 — Present",
    description:
      "I built and run my own Cisco virtualization lab to learn infrastructure hands-on.",
    highlights: [
      "Administer a Cisco UCS rack server with 48 CPU cores, 380 GB of RAM, and 4 TB of storage, managed through VMware ESXi, vCenter, and Cisco CIMC.",
      "Configure VM clusters, DNS, virtual networking, and Windows and Linux environments.",
      "Run self-hosted LLM inference, host applications, and test infrastructure.",
    ],
    tech: ["VMware", "Linux / Windows", "Active Directory", "DNS"],
    keyAchievement: "48 cores · 380 GB RAM · 4 TB storage",
    art: "/cards/cisco-lab.webp",
    artKind: "illustration",
  },
  {
    id: "00",
    number: "02",
    title: "Cenvi",
    subtitle: "Software Developer & Project Lead",
    category: "Software",
    role: "Software Developer & Project Lead",
    period: "January 2026 — Present",
    description:
      "I lead front-end engineering for a multi-tenant event SaaS platform serving Atlanta, New York, and Texas.",
    highlights: [
      "Lead front-end engineering in React and Next.js: production UI components, responsive layouts, and interactive features.",
      "Built internal CRM and onboarding systems on Firebase and Google Cloud, and migrated 300+ active vendors onto the platform.",
      "Coordinate a 12-person team and turn user feedback into product improvements, supporting $372K+ in transactions and 20,000+ ticket sales.",
    ],
    tech: ["React", "Next.js", "Firebase", "Google Cloud"],
    keyAchievement: "20,000+ ticket sales · $372K+ in transactions",
    link: "https://cenvi.events/",
    linkLabel: "Visit Cenvi",
    art: "/brands/cenvi.png",
    artKind: "logo",
    artBackground: "#3810a7",
  },
  {
    id: "dynamo",
    motion: "dynamo",
    artBase: "/cards/ai-evaluation-base.webp",
    number: "03",
    title: "AI evaluation tasks",
    subtitle: "Handshake AI · Project Dynamo",
    category: "Software",
    role: "AI Trainer · Contract",
    period: "May — August 2026",
    description:
      "I designed verifiable programming tasks used to evaluate AI-generated code.",
    highlights: [
      "Designed programming tasks for Project Dynamo with clear specifications and reference solutions.",
      "Built automated verification using Python, C, Docker, and Linux.",
      "Defined failure cases through dependency analysis, workflow recovery, and performance testing.",
    ],
    tech: ["Python / C", "Docker", "Linux", "Automated testing"],
    link: "https://joinhandshake.com/ai/",
    linkLabel: "About Handshake AI",
    art: "/cards/ai-evaluation.webp",
    artKind: "illustration",
  },
  {
    id: "meticulous",
    number: "04",
    title: "Meticulous Health Solutions",
    subtitle: "COO / Software Development & Systems",
    category: "Operations",
    role: "COO / Software Development & Systems",
    period: "May 2026 — Present",
    description:
      "I build the software and workflows behind healthcare intake, onboarding, records, privacy, and compliance.",
    highlights: [
      "Develop software and technical workflows for healthcare intake, onboarding, records management, privacy, and compliance.",
      "Designed and documented 50+ operational workflows.",
      "Helped cut onboarding and documentation cycles from roughly two months to 14 days through process and systems improvements.",
    ],
    tech: ["Process design", "Documentation", "Compliance", "Onboarding"],
    keyAchievement: "50+ workflows · onboarding reduced to 14 days",
    link: "https://meticuloushs.org",
    linkLabel: "Visit Meticulous",
    art: "/brands/meticulous.png",
    artKind: "logo",
    artBackground: "#f3f7fb",
  },
  {
    id: "03",
    motion: "jarvis",
    artBase: "/cards/mini-jarvis-base.webp",
    number: "05",
    title: "Mini Jarvis",
    subtitle: "Embedded AI assistant",
    category: "Systems",
    role: "Hardware & software builder",
    period: "2024 — Present",
    description:
      "I’m building a voice assistant that connects an LLM to real hardware.",
    highlights: [
      "Combine a Raspberry Pi, Python, and voice and LLM workflows with Home Assistant.",
      "Do the electronics myself: assembly, soldering, and hardware integration.",
      "Debug across layers, from voice input and software to the device and what it does.",
    ],
    tech: ["Raspberry Pi", "Python", "Voice interfaces", "Home Assistant"],
    art: "/cards/mini-jarvis.webp",
    artKind: "illustration",
  },
  {
    id: "05",
    motion: "home",
    artBase: "/cards/personal-site-base.webp",
    number: "06",
    title: "A personal digital home",
    subtitle: "Design & development",
    category: "Software",
    role: "Designer & developer",
    period: "Personal project",
    description:
      "I designed and built this portfolio in Next.js, React, and TypeScript.",
    highlights: [
      "Designed the gallery-first layout and generated each project's card artwork.",
      "Built the smooth scrolling, the bending gallery, and the project panels without a graphics library.",
      "Kept it accessible: keyboard controls, visible focus, and reduced-motion support.",
    ],
    tech: ["Next.js", "React", "TypeScript", "CSS 3D"],
    link: "https://github.com/ayaanzahmad/ayaan-portfolio-final",
    linkLabel: "Explore the source",
    art: "/cards/personal-site.webp",
    artKind: "illustration",
  },
];

export function getProject(id: string) {
  return projects.find((p) => p.id === id);
}

export interface Role {
  company: string;
  role: string;
  date: string;
  tag: string;
  bullets: string[];
  logo?: { src: string; kind: "tile" | "square" | "wordmark"; background?: string };
  monogram: string;
  projectId?: string;
}

export const experience: Role[] = [
  {
    company: "StackAI",
    role: "Software Developer",
    date: "Sep 2025 — May 2026",
    tag: "AI agents · San Francisco",
    monogram: "S",
    logo: { src: "/brands/stackai.svg", kind: "wordmark" },
    bullets: [
      "Helped develop high-speed AI agents for enterprise workflow automation, focusing on agent execution performance, responsiveness, and system-wide efficiency.",
      "Contributed to infrastructure scaling and capacity improvements to support higher AI agent workloads, working across software and infrastructure.",
      "StackAI was acquired by Asana in May 2026.",
    ],
  },
  {
    company: "Cenvi",
    role: "Software Developer & Project Lead",
    date: "Jan 2026 — Present",
    tag: "Multi-tenant SaaS",
    monogram: "C",
    logo: { src: "/brands/cenvi.png", kind: "tile", background: "#3810a7" },
    projectId: "00",
    bullets: [
      "Lead front-end engineering with React and Next.js, building production-ready UI components, responsive layouts, and interactive features.",
      "Built internal CRM and onboarding systems with Firebase and Google Cloud, and migrated 300+ active vendors to the live platform.",
      "Coordinate a 12-person team, investigate platform issues, and turn user feedback into product improvements; the platform supports $372K+ in transactions and 20,000+ ticket sales.",
    ],
  },
  {
    company: "Meticulous Health Solutions",
    role: "COO / Software Development & Systems",
    date: "May 2026 — Present",
    tag: "Healthcare operations",
    monogram: "M",
    logo: { src: "/brands/meticulous.png", kind: "wordmark" },
    projectId: "meticulous",
    bullets: [
      "Develop software and technical workflows for healthcare intake, onboarding, records management, privacy, and compliance; designed and documented 50+ operational workflows.",
      "Helped reduce onboarding and documentation cycles from roughly two months to 14 days through process and systems improvements.",
    ],
  },
  {
    company: "Handshake AI",
    role: "AI Trainer · Contract",
    date: "May 2026 — Aug 2026",
    tag: "AI evaluation",
    monogram: "H",
    logo: { src: "/brands/handshake.svg", kind: "wordmark" },
    projectId: "dynamo",
    bullets: [
      "Designed programming tasks for Project Dynamo, including specifications, reference solutions, and automated verification using Python, C, Docker, and Linux.",
      "Defined expected behavior and failure cases so each AI-generated solution could be checked objectively.",
    ],
  },
  {
    company: "Oakwin",
    role: "Software Engineering Intern",
    date: "Aug 2025 — Jan 2026",
    tag: "SaaS automation",
    monogram: "O",
    logo: { src: "/brands/oakwin.png", kind: "square", background: "#000" },
    bullets: [
      "Built a Python-based SaaS application that automates social media content distribution across external platforms using REST API integrations and language-model workflows.",
      "Developed backend routines for dynamic user input, data processing, validation, and exception handling to improve deployment reliability.",
    ],
  },
  {
    company: "Cabbage Soup",
    role: "Software Development Intern",
    date: "Aug 2023 — May 2024",
    tag: "Python & AI",
    monogram: "CS",
    logo: { src: "/brands/cabbage-soup.png", kind: "square", background: "#2e393f" },
    bullets: [
      "Developed Python automation tools and experimented with AI and LLM pipelines, debugging and delivering software in short iterations.",
    ],
  },
  {
    company: "MIST Atlanta",
    role: "Competitions Lead · Event operations automation",
    date: "Aug 2024 — Jul 2025",
    tag: "Community",
    monogram: "M",
    logo: { src: "/brands/mist.png", kind: "tile", background: "#111" },
    bullets: [
      "Developed an event operations automation system supporting annual events with 1,000+ participants and centralizing administrative work.",
      "Designed workflows for participant and volunteer administration, competition coordination, scheduling, and event logistics to reduce manual coordination.",
    ],
  },
];

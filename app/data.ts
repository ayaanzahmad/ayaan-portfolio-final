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
  artBackground?: string;
}

export const projects: Project[] = [
  {
    id: "00",
    number: "01",
    title: "Cenvi",
    subtitle: "Director of Operations · Full-stack development",
    category: "Software",
    role: "Director of Operations / Full-stack development",
    period: "May 2025 — Present",
    description:
      "I run operations and build software for an event-technology platform serving Atlanta, New York, and Texas.",
    highlights: [
      "Coordinate technical and operational delivery with a 12-person team.",
      "Connect product requirements, organizer onboarding, payment processes, CRM workflows, and client communication.",
      "Supported a platform with 20,000+ ticket sales and $372K+ in transactions.",
    ],
    tech: ["Full-stack development", "Payments", "CRM workflows"],
    keyAchievement: "20,000+ ticket sales · $372K+ in transactions",
    link: "https://cenvi.events/",
    linkLabel: "Visit Cenvi",
    art: "/brands/cenvi.png",
    artKind: "logo",
    artBackground: "#3810a7",
  },
  {
    id: "04",
    number: "02",
    title: "The Cisco lab",
    subtitle: "Self-directed infrastructure",
    category: "Systems",
    role: "Builder & systems administrator",
    period: "March 2022 — Present",
    description:
      "I built and run my own Cisco virtualization lab to learn infrastructure hands-on.",
    highlights: [
      "Built and administer a Cisco server with 48 CPU cores, 380 GB of RAM, and 4 TB of storage.",
      "Manage VMware ESXi and vCenter, Linux and Windows environments, Active Directory, DNS, and Cisco CIMC.",
      "Deploy services, troubleshoot across layers, and run local AI workloads.",
    ],
    tech: ["VMware", "Linux / Windows", "Active Directory", "DNS"],
    keyAchievement: "48 cores · 380 GB RAM · 4 TB storage",
    art: "/cards/cisco-lab.webp",
    artKind: "illustration",
  },
  {
    id: "dynamo",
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
    subtitle: "Chief Operating Officer",
    category: "Operations",
    role: "Chief Operating Officer",
    period: "May 2026 — Present",
    description:
      "I lead operations and compliance, turning complex requirements into procedures people can follow.",
    highlights: [
      "Designed and documented 50+ administrative and compliance workflows across four Georgia counties.",
      "Cover referral intake, onboarding, record retention, workforce screening, and audit evidence.",
      "Helped cut onboarding and documentation cycles from roughly two months to 14 days.",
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
  logo?: { src: string; kind: "tile" | "wordmark"; background?: string };
  monogram: string;
  projectId?: string;
}

export const experience: Role[] = [
  {
    company: "Meticulous Health Solutions",
    role: "Chief Operating Officer",
    date: "May 2026 — Present",
    tag: "Operations & compliance",
    monogram: "M",
    logo: { src: "/brands/meticulous.png", kind: "wordmark" },
    projectId: "meticulous",
    bullets: [
      "Designed and documented 50+ administrative and compliance workflows covering referral intake, onboarding, record retention, workforce screening, and audit evidence across four Georgia counties.",
      "Helped reduce onboarding and documentation cycles from roughly two months to 14 days by turning requirements into repeatable procedures, forms, and operational systems.",
    ],
  },
  {
    company: "Cenvi",
    role: "Director of Operations · Full-stack development",
    date: "May 2025 — Present",
    tag: "Software & operations",
    monogram: "C",
    logo: { src: "/brands/cenvi.png", kind: "tile", background: "#3810a7" },
    projectId: "00",
    bullets: [
      "Coordinate technical and operational delivery with a 12-person team, connecting product requirements, organizer onboarding, payment processes, CRM workflows, and client communication.",
      "Support an event-technology platform with 20,000+ ticket sales and $372K+ in transactions across Atlanta, New York, and Texas.",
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
    tag: "Software engineering",
    monogram: "O",
    bullets: [
      "Built Python SaaS automations and backend integrations across REST APIs, data processing, and LLM-based content workflows.",
      "Translated requirements into testable behavior in a multitenant environment.",
    ],
  },
  {
    company: "MIST",
    role: "Competitions Lead · Board member",
    date: "Aug 2024 — Jul 2025",
    tag: "Community leadership",
    monogram: "M",
    bullets: [
      "Coordinated schedules, judges, check-in, scoring, and logistics for 800+ participants.",
      "Led roughly 50 volunteers and organizers through competition days.",
    ],
  },
  {
    company: "CabbageSoup",
    role: "Software Development Intern",
    date: "Aug 2023 — May 2024",
    tag: "Software engineering",
    monogram: "CS",
    bullets: [
      "Developed Python automation and explored AI and LLM pipelines.",
      "Built experience debugging and delivering software in short iterations.",
    ],
  },
];

// Curated portfolio content. Edit this file to change what the site shows;
// Portfolio.tsx only handles layout.

/** Page-size portrait (720px WebP). /profile.jpg stays as the full-size image for search and social. */
export const PORTRAIT = `${import.meta.env.BASE_URL}profile-720.webp`;

/** Every public profile, all under the same handle, in priority order. */
export const HANDLE = "rakibulx33";
export type Social = { name: string; url: string; label: string; group: "Hire" | "Message" | "Social" | "Skills" | "Personal" };
export const SOCIALS: Social[] = [
  { name: "GitHub", url: "https://github.com/rakibulx33", label: "@rakibulx33", group: "Hire" },
  { name: "LinkedIn", url: "https://www.linkedin.com/in/rakibulx33", label: "in/rakibulx33", group: "Hire" },
  { name: "Fiverr", url: "https://www.fiverr.com/rakibulx33", label: "@rakibulx33", group: "Hire" },
  { name: "Telegram", url: "https://t.me/rakibulx33", label: "t.me/rakibulx33", group: "Message" },
  { name: "Facebook", url: "https://www.facebook.com/rakibulx33", label: "fb.com/rakibulx33", group: "Social" },
  { name: "X", url: "https://x.com/rakibulx33", label: "@rakibulx33", group: "Social" },
  { name: "YouTube", url: "https://www.youtube.com/@rakibulx33", label: "@rakibulx33", group: "Social" },
  { name: "Instagram", url: "https://www.instagram.com/rakibulx33", label: "@rakibulx33", group: "Social" },
  { name: "Kaggle", url: "https://www.kaggle.com/rakibulx33", label: "@rakibulx33", group: "Skills" },
  { name: "Codeforces", url: "https://codeforces.com/profile/rakibulx33", label: "rakibulx33", group: "Skills" },
  { name: "LeetCode", url: "https://leetcode.com/u/rakibulx33", label: "u/rakibulx33", group: "Skills" },
  { name: "AtCoder", url: "https://atcoder.jp/users/rakibulx33", label: "rakibulx33", group: "Skills" },
  { name: "CodeChef", url: "https://www.codechef.com/users/rakibulx33", label: "rakibulx33", group: "Skills" },
  { name: "Reddit", url: "https://www.reddit.com/user/rakibulx33", label: "u/rakibulx33", group: "Personal" },
  { name: "TikTok", url: "https://www.tiktok.com/@rakibulx33", label: "@rakibulx33", group: "Personal" },
  { name: "Snapchat", url: "https://www.snapchat.com/add/rakibulx33", label: "rakibulx33", group: "Personal" },
];

/** How a project runs, start to finish (a real sequence, so it is numbered on the page). */
export const PROCESS: { title: string; text: string }[] = [
  { title: "Brief", text: "You tell me what you need: the problem, who it's for and when you'd like it live." },
  { title: "Plan", text: "I reply with questions and a plan: scope, stack and milestones you can agree to." },
  { title: "Build", text: "I build in small milestones you can try as we go, with regular progress updates." },
  { title: "Launch", text: "We ship it. You get the code, the docs and help settling in after launch." },
];

/**
 * The Telegram relay for `hire` briefs (worker/README.md). Set it to "" for email only.
 * VITE_HIRE_RELAY overrides it at build time; the tests use that.
 */
export const HIRE_RELAY: string = import.meta.env.VITE_HIRE_RELAY ?? "https://hire-relay.rakibulx33.workers.dev/";

export const LINKS = {
  email: "rakibulx33@gmail.com",
  github: "https://github.com/rakibulx33",
  linkedin: "https://www.linkedin.com/in/rakibulx33",
  facebook: "https://www.facebook.com/rakibulx33",
};

const GH = "https://github.com/rakibulx33";

export type Project = {
  name: string;
  kind: string;
  description: string;
  stack: string[];
  code?: string;
  live?: string;
  /** Repo is private: shown as a case study with no code link. */
  private?: boolean;
  /** Which kind of work it is. Each service card lists the projects of its kind. */
  line?: Line;
  /** Other kinds of work it also covers. */
  also?: Line[];
};

export const featuredProjects: Project[] = [
  {
    name: "BuildIoT BD",
    line: "commerce",
    kind: "E-commerce platform",
    description:
      "A full online store for electronics and IoT parts in Bangladesh, with customer accounts, local payments and delivery, and a staff admin panel.",
    stack: ["Laravel", "Tailwind CSS"],
    private: true,
  },
  {
    name: "Mira Robo",
    line: "iot",
    also: ["automation", "backend"],
    kind: "Voice desk robot · Robotics Olympiad 2026",
    description:
      "A desk robot you talk to. Press TALK or say “Mira” and it answers out loud: messages and calls between people, timers with a countdown on its face, weather, calendar, email and Telegram, laptop control and sourced research. The ESP32-S3 robot stays thin; a laptop server does the listening, thinking and speaking, and a web dashboard runs it all. A production version for Bangladesh, Mira Robo X, is now in development.",
    stack: ["ESP32-S3", "C++", "FastAPI", "Whisper", "Piper", "Ollama", "React"],
    private: true,
  },
  {
    name: "TradingSpark",
    line: "automation",
    also: ["backend"],
    kind: "Algorithmic trading system",
    description:
      "Breeds thousands of trading-strategy variants with a genetic algorithm on NautilusTrader. Survivors are forward-tested on data they have never seen, and the graded winners go into a vault. From there it builds decorrelated portfolios and runs them 24/7, demo first, with real money only behind an explicit gate.",
    stack: ["Python 3.13", "NautilusTrader", "Parquet", "React", "TypeScript"],
    code: `${GH}/tradingspark`,
  },
  {
    name: "ShopTalk",
    line: "commerce",
    also: ["automation", "backend"],
    kind: "Multi-tenant SaaS",
    description:
      "A multi-tenant storefront platform where each shop gets an AI assistant that helps customers find products by voice and chat.",
    stack: ["Next.js", "Supabase", "AI"],
    private: true,
  },
  {
    name: "Replixon",
    line: "automation",
    also: ["backend"],
    kind: "AI social inbox",
    description:
      "An AI-assisted inbox that brings a business's social messaging channels into one place and helps answer customers faster.",
    stack: ["Next.js", "Supabase", "AI"],
    private: true,
  },
  {
    name: "InstaMiner",
    line: "backend",
    kind: "Mobile + backend platform",
    description:
      "A social engagement platform with a native Android app, a backend API and an admin panel.",
    stack: ["Kotlin", "Python", "Next.js"],
    private: true,
  },
];

export const moreProjects: Project[] = [
  {
    name: "snitchd",
    line: "backend",
    kind: "Team lead · Linux watchdog, open source",
    description: "A lightweight process and resource watchdog for Linux that reads the kernel straight from /proc. It warns on Telegram or email when memory, CPU, disk or processes go wrong, offers Pause and Kill buttons right in the alert, and has a themed terminal dashboard. Released as v2.2 with a docs site. I led the five-person team and built the core engine, alerts and integration.",
    stack: ["Bash", "/proc", "systemd", "Telegram Bot API", "SMTP"],
    code: `${GH}/Snitchd`,
    live: "https://rakibulx33.github.io/Snitchd/",
  },
  {
    name: "ascii-orbit",
    kind: "Live wallpaper for Linux",
    description: "Your computer as a solar system at war, drawn in ASCII and filmed by a 3D camera. The CPU is the star, RAM a ringed planet and disks its moons; processes that hog CPU, leak memory or turn into zombies fly in as enemy ships. Reads /proc once a second and makes no network connections.",
    stack: ["Rust", "OpenGL", "GNOME Shell"],
    code: `${GH}/ascii-orbit-live-wallpaper`,
  },
  {
    name: "Night Hunt",
    kind: "Multiplayer survival horror game",
    description: "A 2D, black-and-white hunters-versus-survivors game for 3 to 10 players. Survivors restore the power and escape while the hunter stops them. Plays over local Wi-Fi from an Android app or a browser, with bots to fill empty slots.",
    stack: ["JavaScript", "Node.js", "WebSocket", "Android"],
    code: `${GH}/nighthunt`,
  },
  {
    name: "Tender Package Builder",
    kind: "Solo build for AI DevFest 2026",
    description: "Turns a tender's requirements and a set of PDFs into one checked, correctly ordered package with a cover page and page footers. Runs in the browser, in English and Bangla; no file is uploaded.",
    stack: ["React", "Vite", "pdf-lib"],
    code: `${GH}/devfest-241-15-223`,
    live: "https://rakibulx33.github.io/devfest-241-15-223/",
  },
  {
    name: "BuildIoT Lab website",
    kind: "Company website",
    description: "The site for an IoT and embedded engineering lab, designed as a lab bench seen from above: services, reference designs, lab notes, and working calculators for battery life, voltage dividers and MQTT data.",
    stack: ["Next.js 16", "React 19", "Tailwind CSS", "MDX", "Vitest"],
    code: `${GH}/buildiot-labs`,
    live: "https://buildiotlabs.com",
  },
  {
    name: "Gikpik website",
    kind: "Company website",
    description: "Bilingual (English and Bangla) site for a software company that helps local Bangladeshi businesses move online, with a particle logo that assembles and reacts to the pointer, scroll-driven motion and a project-brief form.",
    stack: ["HTML", "CSS", "JavaScript", "GSAP", "Lenis"],
    live: "https://gikpik.tech",
  },
  {
    name: "Smart Escape",
    kind: "Evacuation route simulator",
    description: "Finds the lowest-cost route to an open exit and recalculates as corridors or exits are blocked. English/Bangla, keyboard accessible.",
    stack: ["JavaScript", "SVG"],
    code: `${GH}/AI-DEV-FEST-2026-VIBE-CODING-MOCK`,
    live: "https://rakibulx33.github.io/AI-DEV-FEST-2026-VIBE-CODING-MOCK/",
  },
  {
    name: "Preemptive Scheduling Lab",
    kind: "Interactive OS tutorial",
    description: "An interactive tutorial for SRTF, Priority and Round Robin CPU scheduling. Edit the processes, step or play through the clock, watch the Gantt chart, waiting and turnaround times build up, then practise with a quiz.",
    stack: ["JavaScript", "HTML", "CSS"],
    code: `${GH}/preemptive-scheduling-lab`,
  },
  {
    name: "Mosque Admin Panel",
    kind: "Bengali admin system",
    description: "Members with family trees, donations, expenses, bank ledger and printable Bengali reports. Role-based access with CSRF protection and rate limiting.",
    stack: ["Express", "PostgreSQL", "Knex", "EJS"],
    code: `${GH}/Baitur-Rahman-Jame-Mosjid`,
  },
  {
    name: "DIU Job Hub",
    kind: "University job platform",
    description: "Student, recruiter and admin portals, with AI job matching and academic eligibility scoring.",
    stack: ["Next.js 15", "TypeScript", "MySQL", "Groq"],
    code: `${GH}/diujobhub`,
  },
  {
    name: "Upbit Watch",
    kind: "Listing-alert bot",
    description: "Watches Upbit, Binance, Bithumb and Coinbase for new listings, streams live status over WebSocket and sends Telegram alerts.",
    stack: ["Python", "FastAPI", "WebSocket", "SQLite"],
    code: `${GH}/firstlight`,
  },
  {
    name: "MealNChill",
    kind: "Mess management system",
    description: "Meals, attendance, inventory and shared finances for hostels and shared living spaces.",
    stack: ["Next.js 15", "TypeScript", "MongoDB"],
    code: `${GH}/MealNChill`,
  },
  {
    name: "WaitWise",
    kind: "Queue management",
    description: "JavaFX admin desktop app plus a mobile web view. Customers join by QR code and see their live position.",
    stack: ["Java", "JavaFX", "MySQL"],
    code: `${GH}/WaitWise`,
  },
  {
    name: "BongoScript",
    kind: "Team compiler project",
    description: "A programming language with Bangla keywords, transpiled to C. Built for the compiler design course.",
    stack: ["Flex", "Bison", "C", "Node.js"],
    code: "https://github.com/toha129/bongoscript_project",
  },
  {
    name: "Winternet Meter",
    kind: "Windows desktop app",
    description: "A floating, always-on-top meter showing live upload and download speed, with a customizable look.",
    stack: ["C#", ".NET"],
    code: `${GH}/WinternetMeter`,
  },
  {
    name: "Cheatsheet Generator",
    kind: "Document builder",
    description: "Drag-and-drop, block-based cheatsheet builder with templates and PDF export.",
    stack: ["React", "dnd-kit", "jsPDF"],
    code: `${GH}/cheatSheetGenerator`,
  },
  {
    name: "NS Order Forward",
    kind: "Android automation",
    description: "An Android automation app for processing orders in the background.",
    stack: ["Kotlin", "Android"],
    private: true,
  },
  {
    name: "ClanWar Coach",
    kind: "Game stats tracker",
    description: "Clan and player stats for Clash of Clans, served through a caching proxy for the official API.",
    stack: ["React", "Express", "Recharts"],
    code: `${GH}/Clash-of-Clan-Status`,
  },
];

export type Company = {
  name: string;
  kind: string;
  description: string;
  /** What I do there, in a few words. */
  role: string;
  url?: string;
  /** Logo in /public/companies. `plate` puts it on a light tile, for artwork that vanishes on dark. */
  logo?: { src: string; plate?: boolean };
};

/** Companies I build for. No team sizes or ownership split on purpose. */
export const companies: Company[] = [
  {
    name: "Gikpik",
    kind: "Company · software for local businesses",
    description: "A Dhaka software company helping offline shops, clinics and small businesses in Bangladesh move online: websites, mobile apps, billing and order systems, and automation.",
    role: "CEO, plus backend, automation and full-stack development",
    url: "https://gikpik.tech",
    logo: { src: "/companies/gikpik.svg" },
  },
  {
    name: "BuildIoT BD",
    kind: "Sister company · electronics and IoT parts store",
    description: "An online store for electronics and IoT parts in Bangladesh, with local payments, delivery and a staff admin panel.",
    role: "Technical side: platform, backend and design",
    url: "https://buildiotbd.com",
  },
  {
    name: "BuildIoT Lab",
    kind: "Sister company · IoT and embedded engineering",
    description: "IoT and embedded product engineering, from circuit to cloud: hardware R&D, custom PCB design, ESP32 and STM32 firmware, and IoT dashboards and apps, delivered remotely.",
    role: "Technical side: website and IoT builds",
    url: "https://buildiotlabs.com",
    logo: { src: "/companies/buildiot-lab.png", plate: true },
  },
];

/** Research is shown at the idea level only: no titles, venues, co-authors or methods. */
export type Research = {
  title: string;
  summary: string;
};

export const research: Research[] = [
  { title: "Low-cost IoT sensing", summary: "Practical monitoring built from affordable hardware." },
  { title: "Applied machine learning", summary: "Turning raw device data into something people can act on." },
  { title: "Technology for Bangladesh", summary: "Everyday problems close to home." },
];

/** The four kinds of work. */
export type Line = "backend" | "automation" | "commerce" | "iot";

export const services: { key: Line; title: string; short: string; text: string }[] = [
  {
    key: "backend",
    short: "Backend",
    title: "Backend systems and APIs",
    text: "REST and real-time APIs, databases and background jobs in Node.js, Laravel and FastAPI, built to run reliably in production.",
  },
  {
    key: "automation",
    short: "Automation and AI",
    title: "Automation and AI integrations",
    text: "Chatbots, n8n workflows and LLM features that answer customers, sync data between tools and remove manual work.",
  },
  {
    key: "commerce",
    short: "E-commerce",
    title: "E-commerce for Bangladesh",
    text: "Online stores and admin panels with the payment and delivery options Bangladeshi customers expect.",
  },
  {
    key: "iot",
    short: "IoT",
    title: "IoT prototypes",
    text: "ESP32-based sensing and monitoring systems, from the device and firmware to the dashboard.",
  },
];

export const skillGroups: { label: string; items: string[] }[] = [
  { label: "Languages", items: ["TypeScript", "JavaScript", "Python", "PHP", "Kotlin", "Java", "C#", "C", "C++", "Rust", "Bash"] },
  { label: "Backend", items: ["Node.js", "Express", "FastAPI", "Laravel", "Next.js App Router", "REST", "WebSockets"] },
  { label: "Frontend & Mobile", items: ["React", "Tailwind CSS", "MDX", "Livewire", "Filament", "React Three Fiber", "Jetpack Compose"] },
  { label: "Data", items: ["PostgreSQL", "MySQL / MariaDB", "MongoDB", "Supabase", "Redis", "SQLite"] },
  { label: "AI & Voice", items: ["Groq", "Gemini", "Ollama", "Local LLMs", "Whisper", "Piper TTS", "LLM evals"] },
  { label: "Automation", items: ["n8n", "Telegram bots", "Selenium", "Webhooks"] },
  { label: "Linux & DevOps", items: ["Linux", "/proc", "systemd", "Process monitoring", "Docker", "GitHub Actions", "Cloudflare Tunnel", "Vitest"] },
  { label: "Embedded & IoT", items: ["ESP32 / ESP32-S3", "PlatformIO", "Arduino", "I2S audio", "OLED displays", "Firmware", "LoRa"] },
];

/**
 * Résumé content, used by the `resume` builder (src/Resume.tsx). Everything here is already public on the
 * site, so editing the site's data above keeps the generated documents current. Contact details that are
 * not public (a phone number) are typed into the builder and stay in the visitor's browser, never in this repo.
 */
export const PROFILE = {
  name: "Rakibul Hasan",
  title: "Backend & Automation Developer",
  location: "Dhaka, Bangladesh",
  email: LINKS.email,
  website: "rakibulx33.me",
  github: "github.com/rakibulx33",
  linkedin: "linkedin.com/in/rakibulx33",
  summary:
    "Freelance backend and automation developer in Dhaka, Bangladesh, and a third-year CSE student at Daffodil International University. Builds Laravel, Node.js and Python systems, AI integrations and ESP32-based IoT prototypes for businesses and teams. Freelancing since 2022.",
  education: [
    { degree: "BSc in Computer Science and Engineering", school: "Daffodil International University", detail: "Third-year student" },
  ],
  experience: [
    {
      role: "Freelance Backend & Automation Developer",
      org: "Self-employed, remote",
      period: "2022 – present",
      points: [
        "Build REST and real-time APIs, databases and background jobs in Node.js, Laravel and FastAPI for client projects.",
        "Deliver e-commerce stores and admin panels with the payment and delivery options Bangladeshi customers expect.",
        "Build chatbots, n8n workflows and LLM features that answer customers, sync data between tools and remove manual work.",
        "Prototype ESP32-based sensing and monitoring systems, from the device and firmware to the dashboard.",
      ],
    },
  ],
};

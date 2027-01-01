import type {
  AboutProfile,
  CarouselPlate,
  ConnectTopic,
  ContactInfo,
  CurrentlyBuildingItem,
  LearningTrack,
  NoteEntry,
  NowStatus,
  PortraitAssets,
  ProjectItem,
  ProjectSlug,
  RoutePath,
  SocialLinks,
} from '../types/portfolio'
import notesData from './notes.json'

export const ROUTE_LABELS: Record<RoutePath, string> = {
  '/': '00 · HOME',
  '/about': '01 · ABOUT',
  '/projects': '02 · PROJECTS',
  '/notes': '03 · NOTES',
  '/connect': '04 · CONNECT',
}

export const CONTACT_INFO: ContactInfo = {
  name: 'Shashwat Tripathi',
  email: 'shashwattripathi332@gmail.com',
  github: 'https://github.com/ShashwatTripathi08',
  linkedin:
    'https://www.linkedin.com/in/shashwat-tripathi-656917433?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  instagram: 'https://www.instagram.com/shashwat.tripathi18?gwpx=MWQwaGkwdGxlcXd5dA==',
  city: 'Mumbai, India',
  githubHandle: 'github.com/ShashwatTripathi08',
  linkedinHandle: 'linkedin.com/in/shashwat-tripathi',
  instagramHandle: '@shashwat.tripathi18',
}

export const SOCIAL_LINKS: SocialLinks = {
  github: CONTACT_INFO.github,
  linkedin: CONTACT_INFO.linkedin,
  instagram: CONTACT_INFO.instagram,
  email: CONTACT_INFO.email,
}

export const PORTRAIT_ASSETS: PortraitAssets = {
  primary: '/assets/portrait-1.png',
  secondary: '/assets/portrait-2.png',
  studioIdPhoto: '/assets/studio-id-photo.jpg',
  primarySourceLink: 'https://photos.app.goo.gl/D2Jzb1ZWGwCqB5i29',
  secondarySourceLink: 'https://photos.app.goo.gl/8Nqf8mxT1puVB5YN9',
}

export const SITE_TITLE = 'Shashwat Tripathi — Computer Engineering Student & Web Builder'

export const HERO_COPY = {
  eyebrow: 'Portfolio · 2026-27',
  role: 'Computer Engineering · AI & ML',
  intro:
    'Computer Engineering student in Mumbai. Learning AI & ML, building calm, fast web interfaces.',
  primaryCta: 'See the work',
  secondaryCta: 'Get in touch',
  portraitAlt: 'Shashwat looking over his shoulder from a desk piled with notes',
}

export const PROJECTS: ProjectItem[] = [
  {
    index: '01',
    slug: 'tcet-iste-webapp',
    title: 'TCET-ISTE Web App',
    shortTitle: 'Chapter Web App',
    tagline: "The student chapter's official website, written from its real brochure.",
    category: 'Web App',
    year: '2026',
    role: 'Design and development',
    status: 'In progress',
    accent: 'var(--build-iste)',
    accentSoft: 'var(--build-iste-soft)',
    summary:
      "A multi-page website for the TCET-ISTE Student Chapter's 2026-27 term, with pages for events, domains, the team, a toolkit and a member portal.",
    story: [
      "One site for the chapter's whole 2026-27 term: events, domains, the team, a toolkit and a member portal, each on its own route.",
      'Every page is written from the real chapter brochure, so there is no filler text anywhere. The look is bright and kinetic, with navy ink, an orange and an indigo accent, and hard offset shadows that make cards feel like physical objects.',
      'The live v2 build is hosted from a private fork while the public ISTE_webapp repository shows the earlier v1 foundation. Both run on React, Vite and Tailwind CSS with Framer Motion and Lenis, deployed on Vercel.',
    ],
    highlights: [
      'Six routes: home, events, domains, team, toolkit and portal',
      'Written from the real brochure, with no placeholder text',
      'Public ISTE_webapp repo holds the v1 foundation; live v2 deploys from a private fork',
    ],
    stack: ['React 18', 'Vite', 'Tailwind CSS', 'Framer Motion', 'React Router', 'Lenis', 'Lucide'],
    metrics: [
      { label: 'Routes', value: '6' },
      { label: 'Typefaces', value: '4' },
      { label: 'Placeholder text', value: '0' },
    ],
    primaryLanguage: 'JavaScript',
    repoName: 'ISTE_webapp',
    repoUrl: 'https://github.com/ShashwatTripathi08/ISTE_webapp',
    repoVerified: true,
    liveUrl: 'https://iste-webappv2.vercel.app/',
    imageSrc: '/assets/projects/tcet-iste-webapp.png',
  },
  {
    index: '02',
    slug: 'bol-khata',
    title: 'Bol Khata',
    shortTitle: 'Bol Khata',
    tagline: 'One app for your shop — trilingual voice ledger, GST billing, UPI QR and stock.',
    category: 'Voice Utility',
    year: '2026',
    role: 'Design and development',
    status: 'Shipped',
    accent: 'var(--build-bolkhata)',
    accentSoft: 'var(--build-bolkhata-soft)',
    summary:
      'A voice-first counter ledger, inventory, supplier payables and billing app for neighbourhood kirana stores. Speak in English, Hinglish, or Devanagari — fully in the browser.',
    story: [
      'Bol Khata is a counter workspace built for kirana stores. Say something like "Ramesh ke 140 rupaye udhaar likho aur 2 packet doodh stock se kam karo" and both the credit ledger and inventory update immediately.',
      'Everything runs locally with a trilingual English, Hinglish and Devanagari parser — no API key and no backend. It understands Hindi number words like dedh sau, fractions like aadha and pav, and matches customer names fuzzily.',
      'Version 5 expanded the shop console well beyond voice entries: To Pay supplier payables, itemized GST billing across 0, 5, 12 and 18 percent slabs, pure-JS ISO 18004 UPI QR generation, WhatsApp reminders with 7, 15 and 30 day overdue aging, a Close Day summary, CSV import, Contact Picker and 30-day Trash recovery.',
      'For shared counters it adds Owner, Cashier and Helper staff roles protected by salted SHA-256 PINs and WebAuthn unlock, a high-contrast Sunlight Mode, push-to-talk readback, and a 30-second duplicate guard.',
    ],
    highlights: [
      'Trilingual English, Hinglish and Devanagari voice parser with zero backend or API key',
      'To Pay supplier payables, itemized GST billing (0, 5, 12, 18%) and pure-JS UPI QR',
      'WhatsApp reminders, overdue aging, Close Day summary, CSV import and 30-day Trash',
      'Staff roles with salted SHA-256 PIN, WebAuthn unlock and Sunlight Mode',
    ],
    stack: ['JavaScript', 'HTML', 'CSS', 'Web Speech API', 'Web Audio API', 'WebAuthn', 'Docker', 'nginx'],
    metrics: [
      { label: 'Voice languages', value: '3' },
      { label: 'GST slabs', value: '4' },
      { label: 'API keys needed', value: '0' },
    ],
    primaryLanguage: 'JavaScript',
    repoName: 'BolKhata_P2',
    repoUrl: 'https://github.com/ShashwatTripathi08/BolKhata_P2',
    repoVerified: true,
    liveUrl: 'https://bolkhata-psi-two.vercel.app',
    imageSrc: '/assets/projects/bol-khata.png',
  },
  {
    index: '03',
    slug: 'heisenbug-ai',
    title: 'Heisenbug AI',
    shortTitle: 'Heisenbug AI',
    tagline: 'Clean notes and repaired code from messy scans — Free Mode or Gemini Vision.',
    category: 'Agentic AI',
    year: '2026',
    role: 'First developer',
    status: 'Shipped',
    accent: 'var(--build-heisenbug)',
    accentSoft: 'var(--build-heisenbug-soft)',
    summary:
      'Started as a 4-day Python and Streamlit hackathon prototype, now rewritten as an 8-page React 18, Vite 6 and Tailwind v4 web app with in-browser OCR Free Mode and BYOK Gemini Vision.',
    story: [
      'Scanned textbook pages and lecture notes wreck code. Semicolons turn into colons, curly braces turn into parentheses or pipes, indentation disappears, and Ctrl+F stops finding anything.',
      'Heisenbug AI started during a 4-day hackathon on an iPad using cloud environments with Python and Streamlit. I later rewrote it as a full 8-page React 18, Vite 6 and Tailwind CSS v4 web app covering home, tool, no-key Free Mode, diff viewer, cheat sheets, history, why and docs.',
      'Free Mode runs entirely inside the browser using pdfjs-dist and tesseract.js OCR with zero API key needed. When you want higher accuracy on messy layouts, bring-your-own-key Gemini Vision (gemini-3.5-flash-lite) sends raw file bytes directly to the model to repair syntax and sort theory, formulas and code into clean Markdown.',
    ],
    highlights: [
      'Full React 18, Vite 6 and Tailwind v4 rewrite across 8 dedicated pages',
      'Zero-key Free Mode running pdfjs-dist and tesseract.js OCR directly in the browser',
      'BYOK Gemini Vision mode (gemini-3.5-flash-lite) reading raw scan bytes with diff preview',
    ],
    stack: ['React 18', 'Vite 6', 'Tailwind CSS v4', 'Framer Motion', 'pdfjs-dist', 'tesseract.js', 'Gemini Vision', 'Python'],
    metrics: [
      { label: 'App pages', value: '8' },
      { label: 'Scan modes', value: '2' },
      { label: 'First sprint', value: '4 days' },
    ],
    primaryLanguage: 'JavaScript / Python',
    repoName: 'HeisenbugAI_P1',
    repoUrl: 'https://github.com/ShashwatTripathi08/HeisenbugAI_P1',
    repoVerified: true,
    liveUrl: 'https://heisenbug-ai-p1.vercel.app',
    imageSrc: '/assets/projects/heisenbug-ai.png',
  },
  {
    index: '04',
    slug: 'web-browser-p5',
    title: 'Fia Browser',
    shortTitle: 'Fia Browser',
    tagline: 'A calm, translucent Liquid Glass browser with zero npm dependencies.',
    category: 'Browser Tool',
    year: '2026',
    role: 'Design and development',
    status: 'In progress',
    accent: '#C99700',
    accentSoft: 'rgba(234, 179, 8, 0.16)',
    summary:
      'A lightweight browser interface inspired by Arc, Dia and Safari, pairing a zero-dependency Node server with a translucent vanilla JS and CSS frontend.',
    story: [
      'Fia Browser explores how calm and fast a browser shell can feel when you strip away build bloat. It runs on a zero-dependency Node server (server.mjs) paired with plain HTML, CSS and JavaScript.',
      'The visual language borrows from Arc, Dia and Safari: Alabaster and Solar Yellow tones, translucent Liquid Glass panels, native system typography, customizable tab groups, five Start Page background tones and over 120 monoline vector icons with zero emojis.',
      'Built-in views include split view, live autocomplete, integrated search across Wikipedia, DuckDuckGo Instant Answers, Hacker News, MDN, Stack Overflow and Google News RSS, and a Reader View guarded against SSRF. Because it needs the local Node server runtime, it runs locally via npm start while a hosted deployment is still pending.',
    ],
    highlights: [
      'Zero npm dependencies — single Node server.mjs backend and vanilla JS frontend',
      'Split view, tab groups, five Start Page tones and 120+ monoline vector icons',
      'Reader View with SSRF guard plus live autocomplete and multi-source search',
    ],
    stack: ['Node.js', 'JavaScript', 'CSS', 'HTML', 'Liquid Glass UI', 'REST API'],
    metrics: [
      { label: 'Dependencies', value: '0' },
      { label: 'Vector icons', value: '120+' },
      { label: 'Start tones', value: '5' },
    ],
    primaryLanguage: 'JavaScript',
    repoName: 'WebBrowser_P5',
    repoUrl: 'https://github.com/ShashwatTripathi08/WebBrowser_P5',
    repoVerified: true,
    liveUrl: null,
    imageSrc: '/assets/projects/fia-browser.png',
  },
  {
    index: '05',
    slug: 'this-portfolio',
    title: 'This Portfolio',
    shortTitle: 'This Portfolio',
    tagline: 'The site you are on, built in paper and ink.',
    category: 'Meta Build',
    year: '2026',
    role: 'Design and development',
    status: 'In progress',
    accent: 'var(--build-meta)',
    accentSoft: 'var(--build-meta-soft)',
    summary:
      'A five-page portfolio with a paper and ink theme flip, a registration grid, a halftone portrait and an overscroll Easter egg past the footer.',
    story: [
      'The shell is monochrome on purpose: archival paper, press ink, a one pixel registration grid and a layer of grain over everything.',
      'Color only shows up where it means something. The portrait turns from halftone to full color under the cursor or on tap, and each project carries its own accent.',
      'It is TypeScript in strict mode with React, Vite and Tailwind CSS. Framer Motion drives scroll choreography and page transitions, Lenis handles smooth scrolling, Matter.js lazy-loads only for the About page lanyard, and pulling past the footer triggers a playful overscroll Easter egg.',
    ],
    highlights: [
      'Paper and ink theme flip that applies before the page paints',
      'Halftone portrait reveal that works smoothly on desktop hover and mobile touch',
      'Torn-paper page curtain transition and playful footer overscroll Easter egg',
    ],
    stack: ['React', 'Vite', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Lenis', 'OGL'],
    metrics: [
      { label: 'Pages', value: '5' },
      { label: 'Themes', value: '2' },
      { label: 'Typefaces', value: '5' },
    ],
    primaryLanguage: 'TypeScript',
    repoName: 'STPortfolio_P4',
    repoUrl: 'https://github.com/ShashwatTripathi08/STPortfolio_P4',
    repoVerified: true,
    liveUrl: 'https://shashwattripathi.vercel.app',
    imageSrc: '/assets/projects/this-portfolio.png',
  },
]

export function getProjectBySlug(slug: string): ProjectItem | undefined {
  return PROJECTS.find((project) => project.slug === slug)
}

export const ABOUT_PROFILE: AboutProfile = {
  name: 'Shashwat Tripathi',
  role: 'Computer Engineering (AI & ML) student',
  headline: 'Curious about how things work, and building with care.',
  paragraphs: [
    'I’m Shashwat Tripathi, an 18-year-old Computer Engineering student in Mumbai specializing in AI & ML. I like figuring out how and why modern tech actually works—taking things apart until the fundamentals click, then putting them back together my own way.',
    'AI moves fast, so instead of just chasing headlines, I focus on learning the foundations first and experimenting with small builds myself—testing different AI tools, digging into how they work under the hood, and seeing how teams are pushing them forward.',
    'On the web side, I obsess over the tiny details. I’d rather spend extra time making an interface feel clean, quiet, and intentional than ship something half-baked just for the sake of having it up. Quality over quantity, every time.',
  ],
  facts: [
    { label: 'Based in', value: 'Mumbai, India' },
    { label: 'Studying', value: 'Computer Engineering, AI & ML' },
  ],
}

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'c',
    title: 'C',
    note: 'Writing C to see what memory looks like without anything hiding it.',
    language: 'C',
    repoUrl: 'https://github.com/ShashwatTripathi08/C_Learning_Journey',
    detail:
      'Working through pointers, arrays, strings, and manual memory allocation by writing small programs from scratch.',
    milestone: 'Comfortable tracing pointer arithmetic and basic heap allocation.',
  },
  {
    id: 'java',
    title: 'Java',
    note: 'Object-oriented thinking, one small program at a time.',
    language: 'Java',
    repoUrl: 'https://github.com/ShashwatTripathi08/Java_Learning_Journey',
    detail:
      'Practising classes, inheritance, collections, and console programs to get a clear mental model of OOP.',
    milestone: 'Building multi-class exercises with clean encapsulation and input handling.',
  },
  {
    id: 'python',
    title: 'Python',
    note: 'The language most of the AI world speaks, so I am getting fluent.',
    language: 'Python',
    repoUrl: null,
    detail:
      'Using Python for scripting, small utilities, and reading data pipelines without fighting syntax.',
    milestone: 'Built small Python scripts and multimodal API pipelines for turning messy study material into clean text.',
  },
  {
    id: 'typescript',
    title: 'TypeScript and React',
    note: 'Typed UI code that tells me I am wrong before the browser does.',
    language: 'TypeScript',
    repoUrl: null,
    detail:
      'Typing props, contexts, and state updates in strict mode so refactors break at compile time instead of runtime.',
    milestone: 'Keeping multi-page React apps compiling cleanly under strict TypeScript.',
  },
  {
    id: 'ai-ml',
    title: 'AI and ML foundations',
    note: 'Starting with the basics so the new papers make sense when they land.',
    language: 'Python',
    repoUrl: null,
    detail:
      'Focusing on core math intuition, how models take inputs, and testing multimodal APIs on real messy problems.',
    milestone: 'Experimenting with vision prompts and local rule-based parsing side by side.',
  },
  {
    id: 'ui-craft',
    title: 'UI craft',
    note: 'Easing curves, spring physics and the details people feel without noticing.',
    language: 'CSS',
    repoUrl: null,
    detail:
      'Tuning spring stiffness, reduced-motion fallbacks, contrast in both light and dark modes, and typography rhythm.',
    milestone: 'Refining spacing, dot grids, and interaction feedback across this site.',
  },
]

export const CURRENTLY_BUILDING: CurrentlyBuildingItem[] = [
  {
    id: 'portfolio',
    title: 'This portfolio',
    note: 'Paper, ink, scroll choreography and a footer Easter egg.',
    accent: 'var(--build-meta)',
    slug: 'this-portfolio',
  },
  {
    id: 'bolkhata-v5',
    title: 'Bol Khata v5',
    note: 'Trilingual voice ledger, GST billing, UPI QR and staff roles.',
    accent: 'var(--build-bolkhata)',
    slug: 'bol-khata',
  },
  {
    id: 'chapter-site',
    title: 'Chapter web app',
    note: 'Events, domains, the team and a member portal.',
    accent: 'var(--build-iste)',
    slug: 'tcet-iste-webapp',
  },
]

export const CAROUSEL_PLATES: CarouselPlate[] = [
  {
    id: 'plate-iste',
    index: '01',
    title: 'Chapter Web App',
    caption: 'Six routes, written from the real brochure.',
    tone: 'accent',
    accent: 'var(--build-iste)',
    projectSlug: 'tcet-iste-webapp',
    imageSrc: '/assets/projects/tcet-iste-webapp.png',
    category: 'Web App',
    year: '2026',
    liveUrl: 'https://iste-webappv2.vercel.app/',
    repoUrl: 'https://github.com/ShashwatTripathi08/ISTE_webapp',
    tagline: 'Six routes, written from the real brochure.',
  },
  {
    id: 'plate-bolkhata',
    index: '02',
    title: 'Bol Khata',
    caption: 'One app for your shop — voice ledger, GST and UPI QR.',
    tone: 'accent',
    accent: 'var(--build-bolkhata)',
    projectSlug: 'bol-khata',
    imageSrc: '/assets/projects/bol-khata.png',
    category: 'Voice Utility',
    year: '2026',
    liveUrl: 'https://bolkhata-psi-two.vercel.app',
    repoUrl: 'https://github.com/ShashwatTripathi08/BolKhata_P2',
    tagline: 'One app for your shop — trilingual voice ledger, GST billing, UPI QR and stock.',
  },
  {
    id: 'plate-heisenbug',
    index: '03',
    title: 'Heisenbug AI',
    caption: 'Clean notes from messy scans — Free Mode or Gemini.',
    tone: 'accent',
    accent: 'var(--build-heisenbug)',
    projectSlug: 'heisenbug-ai',
    imageSrc: '/assets/projects/heisenbug-ai.png',
    category: 'Agentic AI',
    year: '2026',
    liveUrl: 'https://heisenbug-ai-p1.vercel.app',
    repoUrl: 'https://github.com/ShashwatTripathi08/HeisenbugAI_P1',
    tagline: 'Clean notes and repaired code from messy scans — Free Mode or Gemini Vision.',
  },
  {
    id: 'plate-fia-browser',
    index: '04',
    title: 'Fia Browser',
    caption: 'Liquid Glass browser with zero npm dependencies.',
    tone: 'accent',
    accent: '#C99700',
    projectSlug: 'web-browser-p5',
    imageSrc: '/assets/projects/fia-browser.png',
    category: 'Browser Tool',
    year: '2026',
    liveUrl: null,
    repoUrl: 'https://github.com/ShashwatTripathi08/WebBrowser_P5',
    tagline: 'A calm, translucent Liquid Glass browser with zero npm dependencies.',
  },
  {
    id: 'plate-portfolio',
    index: '05',
    title: 'This Portfolio',
    caption: 'Paper, ink and a theme flip.',
    tone: 'paper',
    accent: 'var(--build-meta)',
    projectSlug: 'this-portfolio',
    imageSrc: '/assets/projects/this-portfolio.png',
    category: 'Meta Build',
    year: '2026',
    liveUrl: 'https://shashwattripathi.vercel.app',
    repoUrl: 'https://github.com/ShashwatTripathi08/STPortfolio_P4',
    tagline: 'The site you are on, built in paper and ink.',
  },
]

export const CONNECT_TOPICS: ConnectTopic[] = [
  {
    id: 'project',
    label: 'A project idea',
    prompt: 'Tell me what you are making and where it is stuck.',
    subject: 'Project idea',
  },
  {
    id: 'build',
    label: 'Building together',
    prompt: 'Pitch me something small we could ship in a weekend.',
    subject: 'Building together',
  },
  {
    id: 'learning',
    label: 'AI and learning',
    prompt: 'Swap notes on AI, ML or whatever you are reading right now.',
    subject: 'Learning notes',
  },
  {
    id: 'work',
    label: 'Work or an internship',
    prompt: 'Share the role, the team and what you would want me to work on.',
    subject: 'Work or internship',
  },
  {
    id: 'hello',
    label: 'Just saying hi',
    prompt: 'No agenda needed. Drop a note.',
    subject: 'Hello',
  },
]

export const NOW_STATUS: NowStatus = {
  label: 'Active focus',
  items: ['Refining STPortfolio_P4', 'BolKhata v5 & Fia Browser', 'AI & ML fundamentals'],
}

export const BUILD_NOTES: NoteEntry[] = notesData as NoteEntry[]

export const PROJECT_SLUGS: ProjectSlug[] = PROJECTS.map((project) => project.slug)
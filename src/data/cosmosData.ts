// ============================================================================
// OWNER & CONTACT PORTALS — Isolated here for quick 1-line customization
// ============================================================================
export const OWNER_PROFILE = {
  name: 'Kuntal Paul',
  handle: 'helplessThor',
  role: 'Senior Data Engineer | AI, Data & Full-Stack Builder | Independent Researcher',
  location: 'Kolkata, India',
  experienceSummary: '4+ Years · Tech Mahindra · Deloitte · Cognizant',
  education: 'B.Tech ECE (9.7/10 CGPA) · RCCIIT, MAKAUT',
  email: 'paulkuntal03@gmail.com',
  github: 'https://github.com/helplessThor',
  linkedin: 'https://www.linkedin.com/in/kuntal-paul',
  instagram: 'https://instagram.com/build_with_kp',
  githubReposEndpoint: 'https://api.github.com/users/helplessThor/repos?per_page=100',
} as const;

export type VisualMode = 'siddhanta' | 'stark';
export type CosmosZone = 'core' | 'orbit1' | 'orbit2' | 'archives' | 'tesseract' | 'dock';

export type NodeArchetype =
  | 'transit-orb'
  | 'topo-earth'
  | 'acoustic-pulsar'
  | 'holo-prism'
  | 'data-mesh'
  | 'medallion-rings'
  | 'cloud-relay'
  | 'binary-moons'
  | 'f1-vortex'
  | 'manuscript-monolith'
  | 'astrolabe-crown';

export interface CosmosNode {
  id: string;
  name: string;
  shortLabel: string;
  zone: 'orbit1' | 'orbit2' | 'archives';
  category: string;
  subtitle: string;
  description: string;
  highlights: string[];
  tech: string[];
  archetype: NodeArchetype;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitY: number;
  scale: number;
  accentSiddhanta: string;
  accentStark: string;
  liveUrl?: string;
  repoName?: string;
  githubUrl?: string;
  badge?: string;
  fallbackStars?: number;
  fallbackLanguage?: string;
}

export const COSMOS_NODES: CosmosNode[] = [
  // ==========================================================================
  // ORBIT I — FLAGSHIP SYSTEMS (Inner Celestial Ring)
  // ==========================================================================
  {
    id: 'busbabu',
    name: 'BusBabu',
    shortLabel: 'BUSBABU',
    zone: 'orbit1',
    category: 'ORBIT I · FLAGSHIP TRANSIT',
    subtitle: 'Offline-Capable Kolkata & District Public Transit Navigator',
    description:
      'Multi-modal spatial transit engine routing across Kolkata & district Govt/Private Bus, Metro, and Auto networks completely offline. Awarded Best Paper & Best Presenter at UEMCOS 2026.',
    highlights: [
      'UEMCOS 2026 Best Paper & Best Presenter Award',
      'Zero-connectivity offline routing across Bus, Metro & Auto graphs',
      'Engineered for low-bandwidth daily commuter reliability',
    ],
    tech: ['TypeScript', 'Offline PWA', 'Spatial Graph', 'Kolkata Transit'],
    archetype: 'transit-orb',
    orbitRadius: 22.0,
    orbitAngle: 0.4,
    orbitSpeed: 0.036,
    orbitY: 1.8,
    scale: 1.35,
    accentSiddhanta: '#10b981',
    accentStark: '#34d399',
    liveUrl: 'https://busbabu.com',
    repoName: 'BusBabu',
    badge: 'UEMCOS 2026 Best Paper',
    fallbackLanguage: 'TypeScript',
  },
  {
    id: 'sadaklive',
    name: 'SadakLive',
    shortLabel: 'SADAKLIVE',
    zone: 'orbit1',
    category: 'ORBIT I · GEOSPATIAL TELEMETRY',
    subtitle: 'Crowdsourced Road Surface & Hazard Intelligence Map',
    description:
      'High-density crowdsourced road surface and civic hazard mapping platform indexing 328,000+ street segments with a signed Android TWA APK for field telemetry capture.',
    highlights: [
      'Covers 328,000+ mapped street segments with live hazard beacons',
      'Distributed as signed Android TWA APK + edge-hosted web app',
      'Real-time surface quality aggregation & spatial tiling',
    ],
    tech: ['Cloudflare Pages', 'Geospatial Tiling', 'Android TWA', 'TypeScript'],
    archetype: 'topo-earth',
    orbitRadius: 22.0,
    orbitAngle: 1.97,
    orbitSpeed: 0.036,
    orbitY: -1.6,
    scale: 1.32,
    accentSiddhanta: '#f59e0b',
    accentStark: '#38bdf8',
    liveUrl: 'https://sadaklive.pages.dev',
    repoName: 'SadakLive',
    badge: '328K+ Segments · TWA APK',
    fallbackLanguage: 'TypeScript',
  },
  {
    id: 'omniplay',
    name: 'OmniPlay',
    shortLabel: 'OMNIPLAY',
    zone: 'orbit1',
    category: 'ORBIT I · BROWSER EXTENSION',
    subtitle: 'Tab-Less Background Web Music Player (v2.0.0)',
    description:
      'Lightweight Manifest V3 browser extension for Chrome Web Store & Microsoft Edge Add-ons delivering persistent, tab-less audio playback and keyboard-driven media control.',
    highlights: [
      'Published on Chrome Web Store & Microsoft Edge Add-ons (v2.0.0)',
      'Runs completely tab-less in background audio pipeline',
      'Zero-bloat playback engine with instant global hotkeys',
    ],
    tech: ['Manifest V3', 'Web Audio', 'Chrome & Edge', 'JavaScript'],
    archetype: 'acoustic-pulsar',
    orbitRadius: 22.0,
    orbitAngle: 3.54,
    orbitSpeed: 0.036,
    orbitY: 2.2,
    scale: 1.28,
    accentSiddhanta: '#ff7b33',
    accentStark: '#818cf8',
    repoName: 'OmniPlay',
    badge: 'v2.0.0 · Chrome & Edge',
    fallbackLanguage: 'JavaScript',
  },
  {
    id: 'vikastracker',
    name: 'VikasTracker',
    shortLabel: 'VIKASTRACKER',
    zone: 'orbit1',
    category: 'ORBIT I · CIVIC OSINT',
    subtitle: 'Indian Infrastructure & CAG Audit Accountability Dashboard',
    description:
      'Civic transparency and public-record intelligence platform cross-referencing Indian infrastructure allocations, Comptroller & Auditor General (CAG) audit flags, and milestone status.',
    highlights: [
      'Links public infrastructure projects directly to CAG audit flags',
      'Structured civic accountability explorer for public records',
      'Deployed on Vercel edge network for instant public lookup',
    ],
    tech: ['React / TypeScript', 'Civic OSINT', 'CAG Audit Data', 'Vercel'],
    archetype: 'holo-prism',
    orbitRadius: 22.0,
    orbitAngle: 5.11,
    orbitSpeed: 0.036,
    orbitY: -1.9,
    scale: 1.3,
    accentSiddhanta: '#fbbf24',
    accentStark: '#22d3ee',
    liveUrl: 'https://vikas-tracker-beta.vercel.app',
    badge: 'Civic OSINT · CAG Audits',
    fallbackLanguage: 'TypeScript',
  },

  // ==========================================================================
  // ORBIT II — ENTERPRISE DATA ENGINES, HARDWARE & AI LABS (Outer Ring)
  // ==========================================================================
  {
    id: 'telecom-dq',
    name: 'Telecom DQ & UC Engine',
    shortLabel: 'TELECOM DQ',
    zone: 'orbit2',
    category: 'ORBIT II · TECH MAHINDRA (2026–PRESENT)',
    subtitle: 'Universal Data Quality, 9,000+ Table Timezone & 12,000+ UC Migration',
    description:
      'Senior Data Engineer & Offshore Technical Lead for one of Canada’s largest telecom operators. Engineered Universal Data Quality across Snowflake/Databricks/Airflow, batch historical timezone correction, and automated Unity Catalog managed/Iceberg migrations.',
    highlights: [
      'Reduced downtime by 75% across 9,000+ tables via fault-tolerant Spark batching',
      'Automated migration of 12,000+ UC & Iceberg tables preserving ACLs & properties',
      '+21% throughput gain via Spark tuning & serverless architecture; ADF API log ingestion',
    ],
    tech: ['PySpark', 'Azure Databricks', 'Unity Catalog / Iceberg', 'Snowflake', 'ADF', 'KQL'],
    archetype: 'data-mesh',
    orbitRadius: 39.0,
    orbitAngle: 0.25,
    orbitSpeed: 0.019,
    orbitY: 3.4,
    scale: 1.5,
    accentSiddhanta: '#ffb84d',
    accentStark: '#00e5ff',
    badge: 'Tech Mahindra · Senior DE',
  },
  {
    id: 'deloitte-medallion',
    name: 'Finance Medallion Lakehouse',
    shortLabel: 'MEDALLION',
    zone: 'orbit2',
    category: 'ORBIT II · DELOITTE (SEP 2025 – FEB 2026)',
    subtitle: '4-Tier Bronze → Silver → Gold → Platinum Financial Forecasting Engine',
    description:
      'Designed and built a multi-layered financial actuals & forecasting Lakehouse on Azure Databricks & Delta Lake with dimensional modeling, time-travel optimization, and dynamic ADF orchestration.',
    highlights: [
      'Reduced executive & ML reporting latency by 30% via Platinum curated layer',
      'Achieved +35% processing throughput via Spark & cluster optimization',
      'Unified UDL, BDL, MDL & manual sources with automated Azure Logic Apps alerts',
    ],
    tech: ['Azure Databricks', 'Delta Lake', 'PySpark', 'Azure Data Factory', 'Azure DevOps'],
    archetype: 'medallion-rings',
    orbitRadius: 39.0,
    orbitAngle: 1.51,
    orbitSpeed: 0.019,
    orbitY: -2.8,
    scale: 1.45,
    accentSiddhanta: '#f59e0b',
    accentStark: '#38bdf8',
    badge: 'Deloitte · Consultant',
  },
  {
    id: 'cognizant-constellation',
    name: 'Global Cloud Data Platforms',
    shortLabel: 'CLOUD FLEET',
    zone: 'orbit2',
    category: 'ORBIT II · COGNIZANT (JUL 2022 – AUG 2025)',
    subtitle: 'World Vision · Food for Hungry · Storebrand Norway · Ambuja Cement',
    description:
      'Led end-to-end Azure Data Platform delivery across NGO, Norwegian insurance, and retail ecosystems, including automated AWS S3 ↔ Azure migration frameworks and scalable pool job clusters.',
    highlights: [
      '+54% Spark performance gain in Azure (Food for Hungry & World Vision)',
      'Up to +71% ADF pipeline performance gain for Storebrand Norway',
      'Built reusable Azure ↔ AWS ecosystem migration & Data Lake framework',
    ],
    tech: ['PySpark', 'Azure Data Factory', 'AWS S3 ↔ Azure', 'Delta Lake', 'SQL / SSIS'],
    archetype: 'cloud-relay',
    orbitRadius: 39.0,
    orbitAngle: 2.76,
    orbitSpeed: 0.019,
    orbitY: 2.6,
    scale: 1.42,
    accentSiddhanta: '#fb923c',
    accentStark: '#60a5fa',
    badge: 'Cognizant · Associate',
  },
  {
    id: 'cupola-pankhudi',
    name: 'Cupola OS & Pankhudi',
    shortLabel: 'CUPOLA & PANKHUDI',
    zone: 'orbit2',
    category: 'ORBIT II · HARDWARE & AI LABS',
    subtitle: 'Android Car Head-Unit Launcher + Autonomous Desktop AI Assistant',
    description:
      'Twin experimental systems: Cupola OS is a custom lightweight Android automotive head-unit launcher engineered for instant cockpit ergonomics, paired with Pankhudi — an autonomous desktop AI assistant.',
    highlights: [
      'Cupola OS: Distraction-free automotive telemetry & media launcher on Android',
      'Pankhudi: Autonomous desktop agent with tool-calling & workflow orchestration',
      'Designed as twin edge-intelligence companions across car & workstation',
    ],
    tech: ['Android / Kotlin', 'Agentic AI', 'MCP / Tool Use', 'Desktop Automation'],
    archetype: 'binary-moons',
    orbitRadius: 39.0,
    orbitAngle: 4.02,
    orbitSpeed: 0.019,
    orbitY: -3.5,
    scale: 1.4,
    accentSiddhanta: '#f97316',
    accentStark: '#22d3ee',
    liveUrl: 'https://cupola-os.kuntalpauloriginal.workers.dev',
    badge: 'Automotive OS + AI Agent',
  },
  {
    id: 'f1-analytics',
    name: 'F1 Racing Data Analytics',
    shortLabel: 'F1 TELEMETRY',
    zone: 'orbit2',
    category: 'ORBIT II · PERSONAL DATA LAB',
    subtitle: 'Formula 1 Drivers & Constructors Dominance Lakehouse',
    description:
      'End-to-end Azure Databricks & ADLS Gen2 analytics engineering project evaluating dominant Formula 1 drivers and constructors across lap times, race wins, and championship points.',
    highlights: [
      'Ingests & transforms multi-season F1 telemetry via PySpark & Spark SQL',
      'Layered ADLS Gen2 storage feeding interactive Power BI dominance reports',
      'Modular Python notebooks architected for reproducible race analytics',
    ],
    tech: ['Azure Databricks', 'ADLS Gen2', 'PySpark', 'Spark SQL', 'Power BI'],
    archetype: 'f1-vortex',
    orbitRadius: 39.0,
    orbitAngle: 5.28,
    orbitSpeed: 0.019,
    orbitY: 1.2,
    scale: 1.38,
    accentSiddhanta: '#ef4444',
    accentStark: '#38bdf8',
    badge: 'Azure Databricks · PySpark',
  },

  // ==========================================================================
  // DEEP SPACE — ARCHIVES & CREDENTIALS SANCTUARY
  // ==========================================================================
  {
    id: 'research-archives',
    name: 'Research Archives',
    shortLabel: 'ARCHIVES',
    zone: 'archives',
    category: 'DEEP SPACE · CHRONOMETRIC SCROLLS',
    subtitle: 'Smart Mobility · Vedic Chronometrics · Geodetic Inversion',
    description:
      'Published and independent interdisciplinary research spanning urban transit systems, statistical chronometric pattern analysis, and historical astronomical geodesy.',
    highlights: [
      'UEMCOS 2026 Smart Mobility Paper — Best Paper & Best Presenter Award',
      'Vedic Astrology Macro-Chronometric Pattern Recognition (Zenodo / KCWorks)',
      'Valmiki Ramayana Geodetic Inversion of Lanka — Spatial Reconstruction',
    ],
    tech: ['UEMCOS 2026 Best Paper', 'Zenodo / KCWorks', 'Geodetic Inversion', 'Chronometrics'],
    archetype: 'manuscript-monolith',
    orbitRadius: 57.0,
    orbitAngle: 0.85,
    orbitSpeed: 0.009,
    orbitY: 8.5,
    scale: 1.65,
    accentSiddhanta: '#ffd166',
    accentStark: '#7dd3fc',
    badge: 'Best Paper · Zenodo / KCWorks',
  },
  {
    id: 'credentials-sanctuary',
    name: 'Credentials & Honors',
    shortLabel: 'CREDENTIALS',
    zone: 'archives',
    category: 'DEEP SPACE · SANCTUARY OF HONORS',
    subtitle: '6 Cloud & AI Certifications · 4x Excellence Awards · 9.7 CGPA',
    description:
      'Verified industry certifications across Databricks, Microsoft Azure, and Oracle Cloud AI, alongside four Cognizant performance awards and top academic honors in Electronics & Communication Engineering.',
    highlights: [
      'Databricks Certified Data Engineer Professional & Associate · DP-203 Azure DE',
      'Oracle Cloud 2025 Certified AI Associate · DP-900 · AZ-900',
      '4x Cognizant Awards (2023–2025) · B.Tech ECE 9.7/10 CGPA (RCCIIT, Kolkata)',
    ],
    tech: ['Databricks DE Pro', 'DP-203 Azure DE', 'OCI 2025 AI', 'B.Tech ECE 9.7 CGPA'],
    archetype: 'astrolabe-crown',
    orbitRadius: 57.0,
    orbitAngle: 4.0,
    orbitSpeed: 0.009,
    orbitY: 6.5,
    scale: 1.6,
    accentSiddhanta: '#ffb84d',
    accentStark: '#38bdf8',
    liveUrl: OWNER_PROFILE.linkedin,
    badge: '6 Certs · 4x Awards',
  },
];

// ============================================================================
// TESSERACT CORE SKILLS — 3D LATTICE NODES AROUND THE GOLAYANTRA CORE
// ============================================================================
export interface TesseractSkill {
  id: string;
  label: string;
  cluster: 'Data & Cloud' | 'AI & Agents' | 'Systems & Spatial';
  position: [number, number, number];
  colorSiddhanta: string;
  colorStark: string;
}

export const TESSERACT_SKILLS: TesseractSkill[] = [
  // Cluster 1: Data & Cloud (Outer Golden/Cyan Ring)
  { id: 'databricks', label: 'Databricks', cluster: 'Data & Cloud', position: [5.4, 2.2, 1.4], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'pyspark', label: 'PySpark & Spark SQL', cluster: 'Data & Cloud', position: [4.2, 3.8, -2.2], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'deltalake', label: 'Delta Lake & Iceberg', cluster: 'Data & Cloud', position: [2.2, 4.8, 2.8], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'azure', label: 'Microsoft Azure & ADF', cluster: 'Data & Cloud', position: [5.8, -0.8, -1.8], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'snowflake', label: 'Snowflake / SQL / KQL', cluster: 'Data & Cloud', position: [3.6, -2.6, 3.8], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'dbt', label: 'dbt', cluster: 'Data & Cloud', position: [1.4, -4.4, -3.2], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },
  { id: 'cloudflare', label: 'Cloudflare Workers / D1 / KV', cluster: 'Data & Cloud', position: [4.8, -3.1, -0.6], colorSiddhanta: '#ffb84d', colorStark: '#00e5ff' },

  // Cluster 2: AI & Agents (Upper/West Astral Cluster)
  { id: 'genai', label: 'GenAI Engineering', cluster: 'AI & Agents', position: [-4.6, 3.4, 2.1], colorSiddhanta: '#ff6b00', colorStark: '#818cf8' },
  { id: 'rag', label: 'RAG Pipelines', cluster: 'AI & Agents', position: [-5.6, 1.2, -1.8], colorSiddhanta: '#ff6b00', colorStark: '#818cf8' },
  { id: 'langgraph', label: 'LangGraph', cluster: 'AI & Agents', position: [-2.8, 4.5, -2.6], colorSiddhanta: '#ff6b00', colorStark: '#818cf8' },
  { id: 'mcp', label: 'MCP Architectures', cluster: 'AI & Agents', position: [-4.2, -1.2, 3.9], colorSiddhanta: '#ff6b00', colorStark: '#818cf8' },
  { id: 'agentic', label: 'Agentic Workflows', cluster: 'AI & Agents', position: [-1.8, 2.6, 4.8], colorSiddhanta: '#ff6b00', colorStark: '#818cf8' },

  // Cluster 3: Systems & Spatial (Lower/South Orbital Cluster)
  { id: 'ts-react', label: 'TypeScript / React', cluster: 'Systems & Spatial', position: [-4.8, -3.0, -2.1], colorSiddhanta: '#34d399', colorStark: '#22d3ee' },
  { id: 'threejs', label: 'Three.js / WebGL', cluster: 'Systems & Spatial', position: [-1.8, -4.6, 2.5], colorSiddhanta: '#34d399', colorStark: '#22d3ee' },
  { id: 'osint', label: 'OSINT / Satellite SAR', cluster: 'Systems & Spatial', position: [-0.6, -3.2, -4.9], colorSiddhanta: '#34d399', colorStark: '#22d3ee' },
  { id: 'android', label: 'Android / Kotlin / PWA', cluster: 'Systems & Spatial', position: [1.6, 0.8, -5.4], colorSiddhanta: '#34d399', colorStark: '#22d3ee' },
];

// ============================================================================
// THE BIFROST DOCK — 5 TOWERING 3D OBELISK PORTALS (SOUTHERN ECLIPTIC)
// ============================================================================
export interface BifrostPortal {
  id: string;
  label: string;
  sublabel: string;
  action: 'url' | 'email' | 'warp';
  target: string;
  colorSiddhanta: string;
  colorStark: string;
}

export const BIFROST_PORTALS: BifrostPortal[] = [
  {
    id: 'github',
    label: 'GITHUB',
    sublabel: '@helplessThor',
    action: 'url',
    target: OWNER_PROFILE.github,
    colorSiddhanta: '#ffb84d',
    colorStark: '#00e5ff',
  },
  {
    id: 'linkedin',
    label: 'LINKEDIN',
    sublabel: 'in/kuntal-paul',
    action: 'url',
    target: OWNER_PROFILE.linkedin,
    colorSiddhanta: '#38bdf8',
    colorStark: '#60a5fa',
  },
  {
    id: 'instagram',
    label: 'INSTAGRAM',
    sublabel: '@build_with_kp',
    action: 'url',
    target: OWNER_PROFILE.instagram,
    colorSiddhanta: '#fb7185',
    colorStark: '#c084fc',
  },
  {
    id: 'email',
    label: 'EMAIL SIGNAL',
    sublabel: OWNER_PROFILE.email,
    action: 'email',
    target: OWNER_PROFILE.email,
    colorSiddhanta: '#34d399',
    colorStark: '#2dd4bf',
  },
  {
    id: 'dossier',
    label: 'CAREER DOSSIER',
    sublabel: '6 Certs · 4+ Yrs',
    action: 'warp',
    target: 'credentials-sanctuary',
    colorSiddhanta: '#ffd166',
    colorStark: '#7dd3fc',
  },
];

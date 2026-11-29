/**
 * Single source of truth for every fact rendered on the site.
 * Edit values here; components never hard-code content.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type SectionId = "top" | "work" | "stack" | "experience" | "arcade" | "afterhours" | "contact";

export interface NavSection {
  id: SectionId;
  label: string;
  index: string;
}

export interface SocialLink {
  id: "github" | "linkedin" | "leetcode";
  label: string;
  handle: string;
  url: string;
}

export interface Profile {
  /** Optional path to a resume PDF in /public, e.g. "/resume.pdf". Leave empty to hide the link. */
  resumeUrl?: string;
  name: string;
  initials: string;
  role: string;
  headline: { lead: string; emphasis: string[] };
  summary: string;
  availability: string;
  location: string;
  email: string;
  phone: string;
  phoneHref: string;
  socials: SocialLink[];
}

export interface Education {
  degree: string;
  specialization: string;
  institution: string;
  shortInstitution: string;
  location: string;
  period: string;
  cgpa: { value: number; scale: number };
}

export interface TelemetryCard {
  id: string;
  label: string;
  value: number;
  decimals: number;
  prefix?: string;
  suffix?: string;
  unit?: string;
  caption: string;
  signal: "cyan" | "emerald";
  visual: "gauge" | "bars" | "dag" | "stream";
}

export interface Metric {
  value: string;
  label: string;
}

export interface Benchmark {
  metric: string;
  value: string;
  context: string;
}

export interface Decision {
  title: string;
  rationale: string;
  tradeoff: string;
}

export interface ArchitectureNode {
  name: string;
  role: string;
}

export type ProjectId = "daedalus" | "numgrad" | "logcleanse";

export interface Project {
  id: ProjectId;
  index: string;
  name: string;
  title: string;
  category: string;
  summary: string;
  stack: string[];
  /** Paste exact repository slugs here: owner/repo */
  repoSlug: string;
  repoUrl: string;
  highlights: Metric[];
  blueprint: { component: string; annotation: string };
  /** Rubber stamp that slams onto the card when it scrolls into view. */
  stamp: string;
  /** Handwritten margin notes beside the live demo. */
  notes: string[];
  caseStudy: {
    problem: string;
    architecture: { overview: string; nodes: ArchitectureNode[] };
    decisions: Decision[];
    benchmarks: Benchmark[];
  };
}

export interface PipelineStage {
  id: string;
  label: string;
  agent: string;
  responsibility: string;
  consumes: string;
  produces: string;
  checkpoint: string;
}

export interface LayoutExperiment {
  id: "vectorization" | "layout";
  label: string;
  question: string;
  baseline: { name: string; detail: string; relative: number };
  optimized: { name: string; detail: string; relative: number };
  result: string;
  resultLabel: string;
}

export interface SkillGroup {
  id: string;
  label: string;
  short: string;
  items: string[];
}

export interface ExperienceItem {
  id: string;
  kind: "leadership" | "competitive" | "credential" | "education";
  title: string;
  org: string;
  period?: string;
  points: string[];
  metrics: Metric[];
  tags?: string[];
  link?: { label: string; url: string };
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

const GITHUB_USER = "AyushSinha2210";

export const profile: Profile = {
  name: "Ayush Sinha",
  initials: "AS",
  role: "Backend Systems, Distributed Event Pipelines & Agentic AI Engineer",
  headline: {
    lead: "I build",
    emphasis: ["distributed systems", "agentic AI", "security tooling"],
  },
  summary:
    "Computer Science undergraduate at VIT Vellore specializing in Information Security. Focused on fault-tolerant distributed pipelines, zero-framework numerical engines, and zero-dependency security tooling.",
  availability: "B.Tech CSE (InfoSec) @ VIT Vellore · 2024–2028",
  location: "Vellore, India",
  email: "ayush22.sinha@gmail.com",
  phone: "+91 95554 69260",
  phoneHref: "tel:+919555469260",
  socials: [
    {
      id: "github",
      label: "GitHub",
      handle: GITHUB_USER,
      url: `https://github.com/${GITHUB_USER}`,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      handle: "ayush22-sinha",
      url: "https://www.linkedin.com/in/ayush22-sinha",
    },
    {
      id: "leetcode",
      label: "LeetCode",
      handle: "Seimei_22Kairoz",
      url: "https://leetcode.com/u/Seimei_22Kairoz/",
    },
  ],
};

export const education: Education = {
  degree: "B.Tech. in Computer Science and Engineering",
  specialization: "Specialization in Information Security",
  institution: "Vellore Institute of Technology (VIT)",
  shortInstitution: "VIT Vellore",
  location: "Vellore, India",
  period: "2024 – 2028",
  cgpa: { value: 8.85, scale: 10 },
};

export const navSections: NavSection[] = [
  { id: "work", label: "Work", index: "01" },
  { id: "stack", label: "Stack", index: "02" },
  { id: "experience", label: "Logbook", index: "03" },
  { id: "arcade", label: "Arcade", index: "04" },
  { id: "afterhours", label: "After Hours", index: "05" },
  { id: "contact", label: "Contact", index: "06" },
];

/* ------------------------------------------------------------------ */
/* Hero telemetry                                                      */
/* ------------------------------------------------------------------ */

export const telemetry: TelemetryCard[] = [
  {
    id: "cgpa",
    label: "CGPA",
    value: 8.85,
    decimals: 2,
    unit: "/ 10",
    caption: "B.Tech CSE (InfoSec) · VIT Vellore",
    signal: "emerald",
    visual: "gauge",
  },
  {
    id: "leetcode",
    label: "LeetCode solved",
    value: 350,
    decimals: 0,
    suffix: "+",
    caption: "Trees · graphs · DP · greedy",
    signal: "cyan",
    visual: "bars",
  },
  {
    id: "agents",
    label: "Kafka pipeline",
    value: 6,
    decimals: 0,
    unit: "agents",
    caption: "DaedalusAI · event-driven DAG",
    signal: "cyan",
    visual: "dag",
  },
  {
    id: "throughput",
    label: "Log CLI throughput",
    value: 50,
    decimals: 0,
    suffix: "k+",
    unit: "logs/s",
    caption: "LogCleanse · O(1) peak memory",
    signal: "emerald",
    visual: "stream",
  },
];

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export const projects: Project[] = [
  {
    id: "daedalus",
    index: "01",
    name: "DaedalusAI",
    title: "Autonomous AI Software Engineering Platform",
    category: "Distributed systems · Agentic AI",
    summary:
      "A six-agent pipeline that takes a feature request from plan to documented, tested code. Every agent is an independent Kafka consumer, and every stage transition is checkpointed to PostgreSQL so a crashed run resumes from the last completed stage instead of starting over.",
    stack: ["Python", "FastAPI", "Apache Kafka", "PostgreSQL", "Docker"],
    repoSlug: "AyushSinha2210/DeodalusAi",
    repoUrl: "https://github.com/AyushSinha2210/DeodalusAi",
    highlights: [
      { value: "90%", label: "E2E completion · 25 integration scenarios" },
      { value: "6", label: "Kafka topics" },
      { value: "4", label: "Docker Compose services" },
      { value: "<2 min", label: "Local setup" },
    ],
    blueprint: {
      component: "<AgentPipeline />",
      annotation: "kafka://daedalus.* → pg.checkpoints",
    },
    stamp: "90% E2E",
    notes: ["every arrow is a Kafka topic", "crash mid-run? resume from the last checkpoint"],
    caseStudy: {
      problem:
        "Single-process agent chains are brittle: one slow LLM call blocks every downstream step, and a crash mid-run throws away all intermediate work. DaedalusAI treats each agent as an isolated service connected by durable message topics so stages scale, fail and recover independently.",
      architecture: {
        overview:
          "A FastAPI gateway accepts a request and publishes it to the first topic. Six agents (Planning, Research, Coding, Review, Testing, Docs) each consume one topic and publish to the next. Stage outputs are persisted as PostgreSQL checkpoints keyed by run ID, and the whole stack boots with Docker Compose.",
        nodes: [
          { name: "FastAPI gateway", role: "Accepts runs, exposes run status, publishes to the first topic" },
          { name: "Apache Kafka", role: "6 topics, one per stage boundary, decoupling producers from consumers" },
          { name: "Agent workers", role: "Planning → Research → Coding → Review → Testing → Docs" },
          { name: "PostgreSQL", role: "Checkpoint store: run state persisted after every stage" },
        ],
      },
      decisions: [
        {
          title: "Kafka topics between every agent",
          rationale:
            "Agents never call each other directly. A slow Coding agent backs up its own topic without blocking Planning or Research for other runs, and any stage can be scaled by adding consumers to its group.",
          tradeoff: "More moving parts than an in-process chain; debugging requires tracing a run ID across topics.",
        },
        {
          title: "PostgreSQL checkpoints per stage",
          rationale:
            "Each agent writes its output before acknowledging the message. On restart, a run resumes from the last persisted stage instead of replaying expensive LLM calls from the beginning.",
          tradeoff: "One extra write per stage transition, which is negligible next to LLM latency.",
        },
        {
          title: "Docker Compose as the unit of deployment",
          rationale:
            "Four services with pinned images give every contributor the same broker, database and gateway, with local setup under two minutes.",
          tradeoff: "Compose is a single-host orchestrator; multi-node scaling would need Kubernetes or a managed broker.",
        },
      ],
      benchmarks: [
        { metric: "End-to-end completion", value: "90%", context: "Across 25 integration scenarios" },
        { metric: "Kafka topics", value: "6", context: "One per pipeline stage" },
        { metric: "Compose services", value: "4", context: "Gateway, broker, database, agents" },
        { metric: "Local setup", value: "<2 min", context: "docker compose up from a clean clone" },
      ],
    },
  },
  {
    id: "numgrad",
    index: "02",
    name: "NumGrad",
    title: "Vectorized Numerical Gradient & Telemetry Diagnostics Engine",
    category: "Numerical computing · Diagnostics",
    summary:
      "A zero-framework gradient engine built on NumPy alone. It computes central finite-difference gradients with sub-1e-6 error, replaces Python loops with vectorized kernels for a 40x+ speedup, and flags adversarial telemetry outliers with a median-absolute-deviation detector.",
    stack: ["Python", "NumPy"],
    repoSlug: "AyushSinha2210/numgrad",
    repoUrl: "https://github.com/AyushSinha2210/numgrad",
    highlights: [
      { value: "40x+", label: "Speedup on 100K matrices" },
      { value: "-25%+", label: "Latency via C-contiguous layout" },
      { value: "<1e-6", label: "Central finite-difference error" },
      { value: "95%+", label: "MAD outlier detection" },
    ],
    blueprint: {
      component: "<GradientBench />",
      annotation: "ndarray[float64] · order='C'",
    },
    stamp: "Verified <1e-6",
    notes: ["drag h and watch the error curve", "too small and float cancellation bites back"],
    caseStudy: {
      problem:
        "Autodiff frameworks hide how gradients are computed and how memory layout drives performance. NumGrad builds the numerical core from first principles so every cost, from the interpreter loop to the cache line, is visible and measurable.",
      architecture: {
        overview:
          "Inputs are normalized into C-contiguous float64 arrays. Gradient kernels perturb all coordinates at once with broadcasting instead of a Python loop, and a diagnostics layer streams telemetry through a robust MAD-based detector.",
        nodes: [
          { name: "Layout normalizer", role: "Coerces inputs to C-contiguous ndarrays before any kernel runs" },
          { name: "Gradient kernels", role: "Vectorized central differences: (f(x+h) − f(x−h)) / 2h" },
          { name: "Telemetry diagnostics", role: "Median absolute deviation scoring for adversarial outliers" },
          { name: "Verification harness", role: "Compares numerical against analytical gradients" },
        ],
      },
      decisions: [
        {
          title: "Central over forward differences",
          rationale:
            "Central differences cancel the first-order error term, giving O(h²) truncation error versus O(h). That is what keeps gradient error below 1e-6.",
          tradeoff: "Two function evaluations per coordinate instead of one.",
        },
        {
          title: "Vectorize first, optimize second",
          rationale:
            "Moving the per-element loop out of the interpreter and into NumPy's compiled kernels produced a 40x+ speedup on 100K-element matrices before any other tuning.",
          tradeoff: "Broadcasting allocates temporary arrays, so peak memory rises with input size.",
        },
        {
          title: "Enforce C-contiguous memory",
          rationale:
            "Strided views force cache-unfriendly access. Normalizing to row-major contiguous buffers cut kernel latency by 25%+.",
          tradeoff: "A one-time copy when callers pass transposed or sliced views.",
        },
        {
          title: "MAD instead of mean and standard deviation",
          rationale:
            "Adversarial outliers inflate the standard deviation they are measured against. The median absolute deviation is robust to that, which lifted detection to 95%+.",
          tradeoff: "Computing a median is O(n) with partitioning, slightly more than a running mean.",
        },
      ],
      benchmarks: [
        { metric: "Vectorized speedup", value: "40x+", context: "vs. Python loop baseline, 100K matrices" },
        { metric: "Layout latency", value: "-25%+", context: "C-contiguous vs. strided buffers" },
        { metric: "Gradient error", value: "<1e-6", context: "Central finite difference vs. analytical" },
        { metric: "Outlier detection", value: "95%+", context: "MAD detector on adversarial telemetry" },
      ],
    },
  },
  {
    id: "logcleanse",
    index: "03",
    name: "LogCleanse",
    title: "Offline-First Security Log Sanitization CLI",
    category: "Security tooling · Stream processing",
    summary:
      "A zero-dependency CLI that streams multi-gigabyte logs through schema validation, injection neutralization and token redaction in constant memory. Statistics are computed in a single pass with Welford's algorithm, so nothing is ever buffered.",
    stack: ["Python (Standard Library)", "CLI", "Unit Testing"],
    repoSlug: "AyushSinha2210/log-cleanse",
    repoUrl: "https://github.com/AyushSinha2210/log-cleanse",
    highlights: [
      { value: "50k+", label: "Records / sec" },
      { value: "O(1)", label: "Peak memory on 500MB+ files" },
      { value: "15+", label: "Blocked attack patterns" },
      { value: "35+", label: "Unit tests · 100% pass" },
    ],
    blueprint: {
      component: "<SanitizerConsole />",
      annotation: "Iterator[str] → Iterator[tuple] · O(1) mem",
    },
    stamp: "35+ tests pass",
    notes: ["try the control-char one", "same escaping rules as the CLI"],
    caseStudy: {
      problem:
        "Security logs are both evidence and an attack surface: they carry injected SQL, script payloads, terminal escape sequences and leaked bearer tokens. Most cleaners load the whole file or pull in heavy dependencies. LogCleanse runs offline on the standard library and never holds more than one record in memory.",
      architecture: {
        overview:
          "A generator pipeline reads the file lazily, validates each row against a typed schema, neutralizes injection payloads with pre-compiled patterns, redacts secrets, and updates running statistics, yielding each clean row straight to the writer.",
        nodes: [
          { name: "Stream reader", role: "csv.reader over a lazy file iterator: one row in memory at a time" },
          { name: "Schema validator", role: "Typed casting with bounds checks: IPv4, status codes, latency range" },
          { name: "Security sanitizer", role: "Pre-compiled SQLi / XSS / control-character / token patterns" },
          { name: "RunningStats", role: "Welford's single-pass mean and variance in O(1) per update" },
        ],
      },
      decisions: [
        {
          title: "Generators end to end",
          rationale:
            "Every stage is an iterator, so memory stays flat whether the input is 5MB or 500MB+. Rows flow reader → validator → sanitizer → writer without materializing a list.",
          tradeoff: "No random access; anything needing multiple passes has to be redesigned as a streaming algorithm.",
        },
        {
          title: "Welford's algorithm for statistics",
          rationale:
            "The naive sum-of-squares formula loses precision catastrophically on large streams. Welford updates the mean and M2 incrementally and stays numerically stable.",
          tradeoff: "One division per update versus pure accumulation.",
        },
        {
          title: "Pre-compiled patterns, standard library only",
          rationale:
            "All regexes compile once at import time, keeping the hot loop free of compilation overhead. With no third-party packages, the tool runs in air-gapped incident-response environments.",
          tradeoff: "Regex heuristics can over-match benign text, which is accepted for log data where false negatives cost more.",
        },
      ],
      benchmarks: [
        { metric: "Throughput", value: "50,000+ rec/s", context: "Single process, CPython" },
        { metric: "Peak memory", value: "O(1)", context: "Generator streaming on 500MB+ files" },
        { metric: "Pattern coverage", value: "15+", context: "SQLi, XSS, control characters, secrets" },
        { metric: "Test suite", value: "35+ tests", context: "100% pass" },
      ],
    },
  },
];

/* ------------------------------------------------------------------ */
/* Widget data                                                         */
/* ------------------------------------------------------------------ */

export const daedalusPipeline: PipelineStage[] = [
  {
    id: "planning",
    label: "Planning",
    agent: "planner",
    responsibility: "Decomposes the feature request into an ordered task graph with acceptance criteria.",
    consumes: "daedalus.requests",
    produces: "daedalus.plans",
    checkpoint: "stage='planning' · plan jsonb",
  },
  {
    id: "research",
    label: "Research",
    agent: "researcher",
    responsibility: "Gathers API references and repository context the coding agent needs.",
    consumes: "daedalus.plans",
    produces: "daedalus.research",
    checkpoint: "stage='research' · context jsonb",
  },
  {
    id: "coding",
    label: "Coding",
    agent: "developer",
    responsibility: "Generates the implementation against the plan and gathered context.",
    consumes: "daedalus.research",
    produces: "daedalus.code",
    checkpoint: "stage='coding' · patch jsonb",
  },
  {
    id: "review",
    label: "Review",
    agent: "reviewer",
    responsibility: "Checks the patch against acceptance criteria and requests revisions.",
    consumes: "daedalus.code",
    produces: "daedalus.reviews",
    checkpoint: "stage='review' · verdict jsonb",
  },
  {
    id: "testing",
    label: "Testing",
    agent: "tester",
    responsibility: "Runs the generated tests in an isolated sandbox and reports results.",
    consumes: "daedalus.reviews",
    produces: "daedalus.tests",
    checkpoint: "stage='testing' · report jsonb",
  },
  {
    id: "docs",
    label: "Docs",
    agent: "documenter",
    responsibility: "Writes documentation for the verified change and closes the run.",
    consumes: "daedalus.tests",
    produces: "runs.status = 'completed'",
    checkpoint: "stage='docs' · artifact jsonb",
  },
];

export const numgradExperiments: LayoutExperiment[] = [
  {
    id: "vectorization",
    label: "Loop vs Vectorized",
    question: "Gradient over a 100K-element matrix",
    baseline: { name: "Python loop baseline", detail: "for i in range(n): perturb one coordinate", relative: 40 },
    optimized: { name: "Vectorized NumPy", detail: "broadcast perturbation over all coordinates", relative: 1 },
    result: "40x+",
    resultLabel: "faster",
  },
  {
    id: "layout",
    label: "Memory Layout",
    question: "Same kernel, different buffer layout",
    baseline: { name: "Strided view", detail: "arr[:, ::2] · non-contiguous access", relative: 1 },
    optimized: { name: "C-contiguous", detail: "np.ascontiguousarray(arr) · row-major", relative: 0.75 },
    result: "-25%+",
    resultLabel: "latency",
  },
];

export const logcleanseReference = {
  throughput: "50,000+",
  memory: "O(1)",
  fileSize: "500MB+",
  tests: "35+",
  testPass: "100%",
};

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skillGroups: SkillGroup[] = [
  { id: "languages", label: "Languages", short: "LANG", items: ["C++", "Java", "Python", "SQL"] },
  {
    id: "backend",
    label: "Backend & APIs",
    short: "API",
    items: ["FastAPI", "Flask", "Spring Boot", "REST APIs", "JWT", "WebSockets"],
  },
  {
    id: "distributed",
    label: "Distributed & Data",
    short: "DATA",
    items: ["Apache Kafka", "RabbitMQ", "Event-Driven Architecture", "PostgreSQL", "MySQL", "Redis"],
  },
  {
    id: "ai",
    label: "AI / ML & Numerical",
    short: "ML",
    items: ["NumPy", "LangChain", "Hugging Face", "Transformers", "Scikit-learn", "Groq API", "Google Gemini API"],
  },
  {
    id: "devops",
    label: "DevOps & CS Core",
    short: "CORE",
    items: [
      "Docker",
      "Git",
      "GitHub",
      "Linux",
      "Postman",
      "DSA",
      "OOP",
      "DBMS",
      "Operating Systems",
      "Computer Networks",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Experience & credentials                                            */
/* ------------------------------------------------------------------ */

export const experience: ExperienceItem[] = [
  {
    id: "iothinc",
    kind: "leadership",
    title: "Management Core Member",
    org: "IoThinc Club, VIT Vellore",
    points: [
      "Directed operations and logistics for 2 technical workshops with 70+ attendees.",
      "Engineered 3 IoT hardware telemetry projects on ESP32 and STM32 microcontrollers.",
      "Mentored 20+ peers across 5+ DSA study sessions covering trees, graphs and dynamic programming.",
    ],
    metrics: [
      { value: "70+", label: "Workshop attendees" },
      { value: "3", label: "IoT telemetry builds" },
      { value: "20+", label: "Peers mentored" },
    ],
    tags: ["ESP32", "STM32", "Trees", "Graphs", "Dynamic Programming"],
  },
  {
    id: "competitive",
    kind: "competitive",
    title: "Competitive Programming & Hackathons",
    org: "LeetCode · Flipkart GRID",
    points: ["350+ DSA problems solved on LeetCode.", "Participant, Flipkart GRID Hackathon."],
    metrics: [{ value: "350+", label: "Problems solved" }],
    link: { label: "LeetCode profile", url: "https://leetcode.com/u/Seimei_22Kairoz/" },
  },
  {
    id: "ml-cert",
    kind: "credential",
    title: "Machine Learning Specialization",
    org: "DeepLearning.AI & Stanford Online · Coursera",
    points: ["Completed."],
    metrics: [],
  },
  {
    id: "education",
    kind: "education",
    title: "B.Tech. in Computer Science and Engineering",
    org: "Vellore Institute of Technology (VIT), Vellore",
    period: "2024 – 2028",
    points: ["Specialization in Information Security."],
    metrics: [{ value: "8.85 / 10", label: "CGPA" }],
  },
];

/* ------------------------------------------------------------------ */
/* Motion & easter-egg data                                            */
/* ------------------------------------------------------------------ */

/** Lines scrolled through the live log ticker under the hero. */
export const tickerLines: string[] = [
  "kafka · daedalus.plans · partition 0 · offset committed",
  "pg · checkpoints · stage='review' persisted",
  "logcleanse · 18 rules loaded · threat neutralized",
  "numgrad · central diff error 9.4e-11 · within tolerance",
  "welford · running variance updated in O(1)",
  "agents · 6/6 consumers healthy",
  "leetcode · 350+ accepted",
  "mad · outlier flagged · z-score robust",
  "docker compose · 4 services up",
  "vit vellore · cgpa 8.85 / 10",
];

export interface Anomaly {
  id: string;
  /** Section element id the anomaly hides inside. */
  section: SectionId;
  /** Position inside that section (CSS percentages). */
  x: string;
  y: string;
  /** Shown in the quarantine log once caught. */
  signature: string;
}

/** Rogue packets hidden across the page, caught one at a time. */
export const anomalies: Anomaly[] = [
  { id: "a1", section: "top", x: "94%", y: "88%", signature: "0xDEAD · malformed header" },
  { id: "a2", section: "work", x: "2.5%", y: "14%", signature: "0xBEEF · replayed offset" },
  { id: "a3", section: "stack", x: "95%", y: "10%", signature: "0xC0DE · forged token" },
  { id: "a4", section: "experience", x: "3%", y: "92%", signature: "0xF00D · CRLF smuggle" },
  { id: "a5", section: "arcade", x: "4%", y: "12%", signature: "0xBAD1 · slipped past the firewall" },
];

export const bootLines: string[] = [
  "booting ayush.sinha …",
  "mounting /projects · 3 flagship systems",
  "kafka · 6 topics online",
  "logcleanse · 18 sanitizer rules loaded",
  "numgrad · gradient check passed (<1e-6)",
  "ready.",
];

/* ------------------------------------------------------------------ */
/* Particle film: each stage is a shape the particles assemble into    */
/* ------------------------------------------------------------------ */

export type StoryShape = "name" | "dag" | "surface" | "shield" | "sphere";

export interface StoryStage {
  shape: StoryShape;
  kicker: string;
  title: string;
  body: string;
  metric?: string;
  projectId?: ProjectId;
}

export const storyStages: StoryStage[] = [
  {
    shape: "name",
    kicker: "fig. A · the operator",
    title: "Ayush Sinha.",
    body: "Backend systems, distributed event pipelines and agentic AI. Keep scrolling: every particle here is about to rebuild something I engineered.",
    metric: "14k particles · one draw call",
  },
  {
    shape: "dag",
    kicker: "fig. B · DaedalusAI",
    title: "Six agents. Six topics. No lost work.",
    body: "Planning, research, coding, review, testing and docs run as independent Kafka consumers, checkpointed to PostgreSQL after every stage.",
    metric: "90% E2E across 25 scenarios",
    projectId: "daedalus",
  },
  {
    shape: "surface",
    kicker: "fig. C · NumGrad",
    title: "A gradient you can see.",
    body: "Central finite differences on a vectorized NumPy core: sub-1e-6 error and 40x+ over the Python-loop baseline.",
    metric: "<1e-6 error · 40x+ speedup",
    projectId: "numgrad",
  },
  {
    shape: "shield",
    kicker: "fig. D · LogCleanse",
    title: "Every log line, inspected.",
    body: "SQL injection, XSS, terminal escapes and leaked tokens neutralized in a single streaming pass, in constant memory.",
    metric: "50k+ records/s · O(1) memory",
    projectId: "logcleanse",
  },
  {
    shape: "sphere",
    kicker: "fig. E · the network",
    title: "Systems that stay up.",
    body: "Distributed, observable, fault-tolerant. Press ` to open a shell and poke at the internals, or keep scrolling.",
    metric: "uptime starts now",
  },
];

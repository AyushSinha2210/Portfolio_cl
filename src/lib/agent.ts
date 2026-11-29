/**
 * A tiny, honest "agent": local BM25 retrieval over this site's own data.
 * No LLM, no network. It plans (extracts terms), retrieves (ranks passages)
 * and writes (stitches the best grounded passages into an answer).
 */

import { education, experience, profile, projects, skillGroups } from "@/data/portfolio";

export interface Passage {
  id: string;
  source: string;
  text: string;
}

export interface AgentTrace {
  terms: string[];
  expanded: string[];
  scanned: number;
  hits: Array<{ passage: Passage; score: number }>;
  answer: string[];
}

const STOP = new Set(
  "a an and are as at be by did do does for from has have how i in is it its me of on or so tell that the this to was what when where which who why with you your ayush he his him about built build make made use used using work worked".split(
    " ",
  ),
);

const SYNONYMS: Record<string, string[]> = {
  ai: ["agent", "agentic", "llm", "machine", "learning"],
  ml: ["machine", "learning", "numpy", "gradient"],
  security: ["sanitization", "injection", "xss", "sqli", "threat", "token", "infosec"],
  secure: ["security", "sanitization"],
  fast: ["speedup", "throughput", "latency", "vectorized"],
  speed: ["speedup", "throughput", "latency"],
  performance: ["speedup", "throughput", "latency", "benchmark"],
  queue: ["kafka", "rabbitmq", "topic"],
  messaging: ["kafka", "topic", "event"],
  database: ["postgresql", "mysql", "redis", "checkpoint"],
  db: ["postgresql", "mysql", "redis"],
  crash: ["checkpoint", "resume", "fault"],
  reliable: ["fault", "tolerant", "checkpoint"],
  test: ["tests", "testing", "unit"],
  grade: ["cgpa"],
  gpa: ["cgpa"],
  college: ["vit", "vellore", "university"],
  university: ["vit", "vellore"],
  contact: ["email", "phone", "linkedin"],
  hire: ["email", "contact"],
  leadership: ["management", "mentored", "club"],
  dsa: ["leetcode", "problems", "algorithms"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+.#\s-]/g, " ")
    .split(/[\s/-]+/)
    .map((t) => t.replace(/^[.]+|[.]+$/g, ""))
    .map((t) => (t.length > 4 && t.endsWith("s") && !/(us|ss|is)$/.test(t) ? t.slice(0, -1) : t))
    .filter((t) => t.length > 1 && !STOP.has(t));
}

let corpus: Passage[] | null = null;

function buildCorpus(): Passage[] {
  const out: Passage[] = [];
  for (const p of projects) {
    out.push({ id: `${p.id}.summary`, source: `${p.name} · overview`, text: `${p.name}: ${p.title}. ${p.summary}` });
    out.push({ id: `${p.id}.problem`, source: `${p.name} · problem`, text: p.caseStudy.problem });
    out.push({ id: `${p.id}.arch`, source: `${p.name} · architecture`, text: p.caseStudy.architecture.overview });
    out.push({ id: `${p.id}.stack`, source: `${p.name} · stack`, text: `${p.name} is built with ${p.stack.join(", ")}.` });
    p.caseStudy.decisions.forEach((d, i) =>
      out.push({ id: `${p.id}.decision${i}`, source: `${p.name} · decision`, text: `${d.title}. ${d.rationale}` }),
    );
    p.caseStudy.benchmarks.forEach((b, i) =>
      out.push({
        id: `${p.id}.bench${i}`,
        source: `${p.name} · benchmark`,
        text: `${p.name} ${b.metric.toLowerCase()}: ${b.value} (${b.context}).`,
      }),
    );
  }
  for (const e of experience) {
    out.push({ id: `exp.${e.id}`, source: `${e.title} · ${e.org}`, text: `${e.title}, ${e.org}. ${e.points.join(" ")}` });
  }
  out.push({
    id: "edu",
    source: "Education",
    text: `${education.degree}, ${education.specialization}, ${education.institution}, ${education.period}. CGPA ${education.cgpa.value} out of ${education.cgpa.scale}.`,
  });
  for (const g of skillGroups) {
    out.push({ id: `skills.${g.id}`, source: `Toolbox · ${g.label}`, text: `${g.label}: ${g.items.join(", ")}.` });
  }
  out.push({
    id: "contact",
    source: "Contact",
    text: `Email ${profile.email}. Phone ${profile.phone}. LinkedIn and GitHub (${profile.socials[0].handle}) are linked in the contact section.`,
  });
  out.push({ id: "summary", source: "About", text: `${profile.name}, ${profile.role}. ${profile.summary}` });
  return out;
}

export function ask(question: string): AgentTrace {
  corpus ??= buildCorpus();
  const docs = corpus.map((p) => ({ passage: p, tokens: tokenize(p.text + " " + p.source) }));

  const terms = Array.from(new Set(tokenize(question)));
  const expanded = Array.from(new Set(terms.flatMap((t) => SYNONYMS[t] ?? []))).filter((t) => !terms.includes(t));
  const weights = new Map<string, number>();
  terms.forEach((t) => weights.set(t, 1));
  expanded.forEach((t) => weights.set(t, 0.45));

  const N = docs.length;
  const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / N;
  const df = new Map<string, number>();
  for (const [t] of weights) df.set(t, docs.filter((d) => d.tokens.includes(t)).length);

  const k1 = 1.3;
  const b = 0.72;
  const hits = docs
    .map((d) => {
      let score = 0;
      for (const [t, w] of weights) {
        const tf = d.tokens.filter((x) => x === t).length;
        if (!tf) continue;
        const n = df.get(t) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        score += w * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.tokens.length) / avgLen)));
      }
      return { passage: d.passage, score };
    })
    .filter((h) => h.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3);

  const answer =
    hits.length === 0
      ? [
          "Nothing in this portfolio matches that. Try asking about Kafka, checkpoints, gradients, sanitization, CGPA, leadership or contact.",
        ]
      : hits
          .filter((h, i) => i === 0 || h.score >= hits[0].score * 0.45)
          .slice(0, 2)
          .map((h) => h.passage.text);

  return { terms, expanded, scanned: N, hits, answer };
}

/**
 * Live content from the production Atlas site
 * https://mainchallenge-fawn.vercel.app
 * Deep links: /#/chronologie/{year}/{id}  (ex: /#/chronologie/2020/polio)
 */
import type {
  AtlasOverview,
  AtlasSource,
  Exhibit,
  World,
} from "../data/atlas.js";

const DEFAULT_SITE = "https://mainchallenge-fawn.vercel.app";
const DEFAULT_TTL_MS = 10 * 60 * 1000;

export function siteBaseUrl(): string {
  return (process.env.CYBERG_SITE_URL ?? DEFAULT_SITE).replace(/\/$/, "");
}

function cacheTtlMs(): number {
  const raw = Number(process.env.CYBERG_CACHE_TTL_MS);
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_TTL_MS;
}

const EVIDENCE_LABELS: Record<string, string> = {
  histoire: "Histoire documentée",
  plausible: "Scénario plausible",
  recherche: "Recherche en cours",
  imagine: "Futur imaginé",
  question: "Question ouverte",
};

interface SiteSnapshot {
  fetchedAt: number;
  bundleUrl: string;
  overview: AtlasOverview;
  worlds: World[];
  exhibits: Exhibit[];
}

let cache: SiteSnapshot | null = null;
let inflight: Promise<SiteSnapshot> | null = null;

function field(block: string, name: string): string {
  const m = block.match(new RegExp(`${name}:\`([\\s\\S]*?)\``));
  return m?.[1]?.trim() ?? "";
}

function parseSubjects(block: string): string[] {
  const m = block.match(/subjects:\[([\s\S]*?)\]/);
  if (!m) return [];
  return [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
}

function parseSources(block: string): AtlasSource[] {
  const sources: AtlasSource[] = [];
  // Pattern inside exhibits: {label:`...`,detail:`...`,url:`...`} or without url
  const re =
    /\{label:`([^`]+)`,detail:`([^`]*)`(?:,url:`([^`]*)`)?\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    sources.push({
      label: m[1],
      detail: m[2] || undefined,
      url: m[3] || undefined,
    });
  }
  return sources;
}

function exhibitUrl(year: number, id: string): string {
  return `${siteBaseUrl()}/#/chronologie/${year}/${id}`;
}

function worldUrl(id: string): string {
  return `${siteBaseUrl()}/#/mondes/${id}`;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      Accept: "*/*",
      "User-Agent": "CyberG-MCP/1.0 (+https://github.com/bilelbzeouich/mcp_nuit_info)",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

async function resolveBundleUrl(): Promise<string> {
  const html = await fetchText(`${siteBaseUrl()}/`);
  const m = html.match(/src="\.\/assets\/(index-[^"]+\.js)"/);
  if (!m) throw new Error("Atlas SPA bundle not found in index.html");
  return `${siteBaseUrl()}/assets/${m[1]}`;
}

function parseWorlds(js: string): World[] {
  const worlds: World[] = [];
  const re =
    /\{id:`([a-z]+)`,n:`([^`]+)`,name:`([^`]+)`,question:`([^`]+)`,subjects:\[/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(js)) !== null) {
    const block = js.slice(m.index, m.index + 800);
    worlds.push({
      id: m[1],
      n: m[2],
      name: m[3],
      question: m[4],
      subjects: parseSubjects(block),
      url: worldUrl(m[1]),
    });
  }
  // Keep the six museum worlds only
  return worlds.filter((w) =>
    ["vivant", "intelligence", "planete", "transformation", "inconnu", "humanite"].includes(
      w.id,
    ),
  );
}

function parseExhibits(js: string, worlds: World[]): Exhibit[] {
  const worldName = new Map(worlds.map((w) => [w.id, w.name]));
  const exhibits: Exhibit[] = [];
  const re =
    /\{id:`([a-z0-9\-]+)`,title:`([^`]+)`,short:`([^`]*)`,year:(\d{4}),dateLabel:`([^`]*)`,world:`([^`]+)`,evidence:`([^`]+)`,archetype:`([^`]+)`,hook:`([^`]*)`,challenge:`([^`]*)`/g;

  let m: RegExpExecArray | null;
  while ((m = re.exec(js)) !== null) {
    const block = js.slice(m.index, m.index + 4500);
    const year = Number(m[4]);
    const id = m[1];
    exhibits.push({
      id,
      title: m[2],
      short: m[3],
      year,
      dateLabel: m[5],
      world: m[6],
      worldName: worldName.get(m[6]) ?? m[6],
      evidence: m[7],
      evidenceLabel: EVIDENCE_LABELS[m[7]] ?? m[7],
      archetype: m[8],
      hook: m[9],
      challenge: m[10],
      discovery: field(block, "discovery"),
      impact: field(block, "impact"),
      contributors: field(block, "contributors"),
      limits: field(block, "limits"),
      next: field(block, "next"),
      sources: parseSources(block),
      url: exhibitUrl(year, id),
    });
  }
  return exhibits;
}

function buildOverview(worlds: World[], exhibits: Exhibit[]): AtlasOverview {
  const years = exhibits.map((e) => e.year);
  return {
    title: "2046 — L’Atlas des possibles",
    tagline: "Le futur se souvient de nous.",
    description:
      "Musée numérique des réussites de l’Humanité (2006–2046). Chronologie interactive : fragments, mondes et futurs possibles.",
    website: siteBaseUrl(),
    chronologieUrl: `${siteBaseUrl()}/#/chronologie`,
    exhibitCount: exhibits.length,
    yearRange: {
      min: Math.min(...years),
      max: Math.max(...years),
    },
    worlds: worlds.map((w) => ({
      id: w.id,
      name: w.name,
      count: exhibits.filter((e) => e.world === w.id).length,
      url: w.url,
    })),
  };
}

async function buildSnapshot(): Promise<SiteSnapshot> {
  const bundleUrl = await resolveBundleUrl();
  const js = await fetchText(bundleUrl);
  const worlds = parseWorlds(js);
  const exhibits = parseExhibits(js, worlds);
  console.assert(
    exhibits.length >= 20,
    `expected ≥20 exhibits from Atlas SPA, got ${exhibits.length}`,
  );
  console.assert(
    exhibits.some((e) => e.id === "polio" && e.year === 2020),
    "polio 2020 exhibit missing from Atlas SPA parse",
  );
  return {
    fetchedAt: Date.now(),
    bundleUrl,
    overview: buildOverview(worlds, exhibits),
    worlds,
    exhibits,
  };
}

export async function getSiteSnapshot(force = false): Promise<SiteSnapshot> {
  const ttl = cacheTtlMs();
  if (!force && cache && (ttl === 0 || Date.now() - cache.fetchedAt < ttl)) {
    return cache;
  }
  if (!force && inflight) return inflight;

  inflight = buildSnapshot()
    .then((snap) => {
      cache = snap;
      return snap;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export function clearSiteCache(): void {
  cache = null;
}

export function chronologieLink(year: number, id: string): string {
  return exhibitUrl(year, id);
}

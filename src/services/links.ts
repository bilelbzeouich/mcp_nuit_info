/**
 * Direct deep links into the production Atlas website.
 * Example: https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio
 */
import { getSiteSnapshot, siteBaseUrl } from "./website.js";

export interface ProdLink {
  id: string;
  title: string;
  path: string;
  url: string;
  aliases: string[];
  kind: "home" | "page" | "world" | "exhibit" | "chronologie";
}

function link(
  id: string,
  title: string,
  path: string,
  aliases: string[],
  kind: ProdLink["kind"],
): ProdLink {
  const base = siteBaseUrl();
  const normalized = path.startsWith("/") || path.startsWith("#")
    ? path
    : `/#/${path.replace(/^\//, "")}`;
  // Hash-router paths are stored as /#/...
  const hashPath = normalized.startsWith("/#/")
    ? normalized
    : normalized === "/"
      ? "/"
      : normalized.startsWith("#/")
        ? `/${normalized}`
        : normalized;
  return {
    id,
    title,
    path: hashPath,
    url: hashPath === "/" ? `${base}/` : `${base}${hashPath}`,
    aliases: aliases.map((a) => a.toLowerCase()),
    kind,
  };
}

export function staticProdLinks(): ProdLink[] {
  return [
    link("home", "Accueil — Atlas des possibles", "/", ["accueil", "home", "atlas"], "home"),
    link(
      "chronologie",
      "Open Space / Chronologie",
      "/#/chronologie",
      ["chronologie", "timeline", "open space", "espace"],
      "chronologie",
    ),
    link(
      "observatoire",
      "Observatoire",
      "/#/observatoire",
      ["observatoire"],
      "page",
    ),
    link("mondes", "Les six mondes", "/#/mondes", ["mondes", "worlds"], "world"),
    link(
      "polio",
      "2020 — L’Afrique libérée de la polio sauvage",
      "/#/chronologie/2020/polio",
      ["polio", "poliomyélite", "afrique 2020"],
      "exhibit",
    ),
  ];
}

function normalize(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function scoreLink(item: ProdLink, needle: string): number {
  const n = normalize(needle);
  if (!n) return 0;
  const id = normalize(item.id);
  const title = normalize(item.title);
  const path = normalize(item.path);
  if (id === n || item.aliases.some((a) => normalize(a) === n)) return 100;
  if (path.includes(`/chronologie/`) && path.endsWith(`/${n}`)) return 95;
  if (id.startsWith(n) || item.aliases.some((a) => normalize(a).startsWith(n)))
    return 80;
  if (title.includes(n) || path.includes(n)) return 60;
  if (item.aliases.some((a) => normalize(a).includes(n))) return 50;
  const tokens = n.split(/[^a-z0-9]+/).filter((t) => t.length > 1);
  if (
    tokens.length &&
    tokens.every(
      (t) =>
        id.includes(t) ||
        title.includes(t) ||
        path.includes(t) ||
        item.aliases.some((a) => normalize(a).includes(t)),
    )
  ) {
    return 40;
  }
  return 0;
}

export async function listProdLinks(): Promise<ProdLink[]> {
  const byId = new Map(staticProdLinks().map((l) => [l.id, l]));

  try {
    const site = await getSiteSnapshot();
    for (const world of site.worlds) {
      byId.set(
        `world-${world.id}`,
        link(
          `world-${world.id}`,
          world.name,
          `/#/mondes/${world.id}`,
          [world.id, world.name, ...world.subjects.slice(0, 4)],
          "world",
        ),
      );
    }
    for (const exhibit of site.exhibits) {
      byId.set(
        exhibit.id,
        link(
          exhibit.id,
          `${exhibit.year} — ${exhibit.title}`,
          `/#/chronologie/${exhibit.year}/${exhibit.id}`,
          [
            exhibit.id,
            exhibit.short,
            exhibit.title,
            String(exhibit.year),
            exhibit.world,
            exhibit.worldName,
          ],
          "exhibit",
        ),
      );
    }
  } catch {
    // shortcut: static links (incl. polio) still work if SPA fetch fails
  }

  return [...byId.values()];
}

export async function resolveProdLink(topic: string): Promise<{
  match: ProdLink | null;
  alternatives: ProdLink[];
  website: string;
}> {
  const links = await listProdLinks();
  const website = siteBaseUrl();
  const q = topic.trim();
  if (!q) {
    return { match: null, alternatives: links, website };
  }

  // Accept pasted paths like chronologie/2020/polio
  const pathMatch = q.match(/(?:#\/)?chronologie\/(\d{4})\/([a-z0-9\-]+)/i);
  if (pathMatch) {
    const url = `${website}/#/chronologie/${pathMatch[1]}/${pathMatch[2]}`;
    const existing =
      links.find((l) => l.url === url) ??
      link(
        pathMatch[2],
        `${pathMatch[1]} / ${pathMatch[2]}`,
        `/#/chronologie/${pathMatch[1]}/${pathMatch[2]}`,
        [],
        "exhibit",
      );
    return { match: existing, alternatives: [], website };
  }

  const ranked = links
    .map((item) => ({ item, score: scoreLink(item, q) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    return { match: null, alternatives: links.slice(0, 8), website };
  }

  return {
    match: ranked[0].item,
    alternatives: ranked.slice(1, 6).map((r) => r.item),
    website,
  };
}

export function formatProdLink(linkItem: ProdLink): string {
  return `- [${linkItem.title}](${linkItem.url})`;
}

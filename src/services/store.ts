import type { Exhibit, World } from "../data/atlas.js";
import { getSiteSnapshot, siteBaseUrl } from "./website.js";

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length > 1);
}

function matchesTokens(haystack: string, query: string): boolean {
  const needles = tokenize(query);
  if (needles.length === 0) return true;
  const words = tokenize(haystack);
  return needles.every((needle) =>
    words.some(
      (w) =>
        w === needle ||
        w.startsWith(needle) ||
        (needle.startsWith(w) && w.length >= 4),
    ),
  );
}

export async function getOverview() {
  return (await getSiteSnapshot()).overview;
}

export async function listWorlds(): Promise<World[]> {
  return (await getSiteSnapshot()).worlds;
}

export async function listExhibits(): Promise<Exhibit[]> {
  return (await getSiteSnapshot()).exhibits;
}

export async function getExhibitById(id: string): Promise<Exhibit | undefined> {
  const needle = id.trim().toLowerCase();
  return (await listExhibits()).find((e) => e.id.toLowerCase() === needle);
}

export async function getExhibitByYearAndId(
  year: number,
  id: string,
): Promise<Exhibit | undefined> {
  const exhibit = await getExhibitById(id);
  if (!exhibit) return undefined;
  return exhibit.year === year ? exhibit : undefined;
}

export interface SearchExhibitsInput {
  query?: string;
  world?: string;
  year?: number;
  evidence?: string;
  limit?: number;
}

export async function searchExhibits(
  input: SearchExhibitsInput = {},
): Promise<Exhibit[]> {
  const exhibits = await listExhibits();
  const q = input.query?.trim() ?? "";
  const world = input.world?.trim().toLowerCase();
  const evidence = input.evidence?.trim().toLowerCase();
  const limit = Math.min(Math.max(input.limit ?? 24, 1), 50);

  const matches = exhibits.filter((e) => {
    if (input.year != null && e.year !== input.year) return false;
    if (
      world &&
      !e.world.toLowerCase().includes(world) &&
      !e.worldName.toLowerCase().includes(world)
    ) {
      return false;
    }
    if (
      evidence &&
      e.evidence.toLowerCase() !== evidence &&
      !e.evidenceLabel.toLowerCase().includes(evidence)
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      e.id,
      e.title,
      e.short,
      e.hook,
      e.challenge,
      e.discovery,
      e.impact,
      e.world,
      e.worldName,
      e.evidence,
      e.evidenceLabel,
      e.dateLabel,
      ...e.sources.map((s) => `${s.label} ${s.detail ?? ""}`),
    ].join(" ");
    return matchesTokens(haystack, q);
  });

  return matches.slice(0, limit);
}

export function formatExhibit(exhibit: Exhibit): string {
  const sources =
    exhibit.sources.length === 0
      ? "_Aucune source parsée_"
      : exhibit.sources
          .map((s) =>
            s.url
              ? `- [${s.label}](${s.url})${s.detail ? ` — ${s.detail}` : ""}`
              : `- ${s.label}${s.detail ? ` — ${s.detail}` : ""}`,
          )
          .join("\n");

  return [
    `# ${exhibit.title}`,
    "",
    `**Lien prod :** ${exhibit.url}`,
    `**Id :** ${exhibit.id}`,
    `**Année :** ${exhibit.year} (${exhibit.dateLabel})`,
    `**Monde :** ${exhibit.worldName} (\`${exhibit.world}\`)`,
    `**Statut :** ${exhibit.evidenceLabel}`,
    "",
    exhibit.hook,
    "",
    "## Enjeu",
    exhibit.challenge,
    "",
    "## Découverte",
    exhibit.discovery || "_—_",
    "",
    "## Impact",
    exhibit.impact || "_—_",
    "",
    "## Contributeurs",
    exhibit.contributors || "_—_",
    "",
    "## Limites",
    exhibit.limits || "_—_",
    "",
    "## Et ensuite",
    exhibit.next || "_—_",
    "",
    "## Sources",
    sources,
    "",
    `Chronologie : ${siteBaseUrl()}/#/chronologie`,
  ].join("\n");
}

export function formatExhibitCards(list: Exhibit[]): string {
  if (list.length === 0) return "Aucune fiche trouvée.";
  return list
    .map(
      (e) =>
        `### ${e.title}\n- **id:** ${e.id}\n- **année:** ${e.year}\n- **monde:** ${e.worldName}\n- **statut:** ${e.evidenceLabel}\n- **lien:** ${e.url}\n- ${e.hook}`,
    )
    .join("\n\n");
}

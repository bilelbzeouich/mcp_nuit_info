import {
  articles,
  catalogMeta,
  domains,
  type Article,
} from "../data/exploits.js";

export function getOverview() {
  return {
    title: catalogMeta.title,
    generatedOn: catalogMeta.generated_on,
    language: catalogMeta.language,
    structure: catalogMeta.structure,
    sourcePolicy: catalogMeta.source_policy,
    notes: catalogMeta.notes,
    articleCount: articles.length,
    domains: domains.map((d) => ({
      name: d.name,
      achievements: d.achievements_2006_2026.length,
      futures: d.future_2026_2046.length,
      total: d.achievements_2006_2026.length + d.future_2026_2046.length,
    })),
  };
}

export function listDomains() {
  return getOverview().domains;
}

export function getArticleById(id: string): Article | undefined {
  const needle = id.trim().toLowerCase();
  return articles.find((a) => a.id.toLowerCase() === needle);
}

export interface SearchArticlesInput {
  query?: string;
  domain?: string;
  status?: string;
  kind?: "achievement" | "future";
  limit?: number;
}

export function searchArticles(input: SearchArticlesInput = {}): Article[] {
  const q = input.query?.trim().toLowerCase() ?? "";
  const domain = input.domain?.trim().toLowerCase();
  const status = input.status?.trim().toLowerCase();
  const kind = input.kind;
  const limit = Math.min(Math.max(input.limit ?? 20, 1), 75);

  const matches = articles.filter((a) => {
    if (domain && !a.domain.toLowerCase().includes(domain)) return false;
    if (status && a.status.toLowerCase() !== status) return false;
    if (kind && a.kind !== kind) return false;
    if (!q) return true;
    const haystack = [
      a.id,
      a.title,
      a.description,
      a.period,
      a.domain,
      a.status,
      a.certainty,
      ...a.sources.map((s) => s.title),
    ]
      .join(" ")
      .toLowerCase();
    return (
      haystack.includes(q) ||
      q.split(/\s+/).some((token) => token && haystack.includes(token))
    );
  });

  return matches.slice(0, limit);
}

/** Markdown article suitable for an IA agent to present as-is. */
export function formatArticle(article: Article): string {
  const sources = article.sources
    .map(
      (s) =>
        `- [${s.title}](${s.url})${s.verified ? " _(vérifié)_" : ""}`,
    )
    .join("\n");

  const lines = [
    `# ${article.title}`,
    "",
    `**Id :** ${article.id}`,
    `**Domaine :** ${article.domain}`,
    `**Période :** ${article.period}`,
    `**Statut :** ${article.status} · **Certitude :** ${article.certainty}`,
    `**Type :** ${article.kind === "achievement" ? "Réalisation 2006-2026" : "Projection 2026-2046"}`,
    "",
    article.description,
    "",
    "## Sources",
    sources || "_Aucune source_",
  ];

  if (article.also_in?.length) {
    lines.push("", `_Aussi référencé : ${article.also_in.join(", ")}_`);
  }

  return lines.join("\n");
}

export function formatArticleCards(list: Article[]): string {
  if (list.length === 0) return "Aucun article trouvé.";
  return list
    .map(
      (a) =>
        `### ${a.title}\n- **id:** ${a.id}\n- **domaine:** ${a.domain}\n- **période:** ${a.period}\n- **statut:** ${a.status}\n- ${a.description}`,
    )
    .join("\n\n");
}

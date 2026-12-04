import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  formatArticle,
  formatArticleCards,
  getArticleById,
  getOverview,
  listDomains,
  searchArticles,
} from "../services/store.js";

function textResult(text: string, isError = false) {
  return {
    content: [{ type: "text" as const, text }],
    ...(isError ? { isError: true } : {}),
  };
}

/**
 * Fresh MCP server instance per connection/request (stateless HTTP).
 * Tools read the exploits catalog (articles) shared with /api.
 */
export function createCyberGMcpServer(): McpServer {
  const server = new McpServer({
    name: "cyberg-mcp",
    version: "1.0.0",
  });

  server.registerTool(
    "get_overview",
    {
      description:
        "Vue d'ensemble du catalogue « Les grands exploits de l'humanité (2006-2046) » : structure, domaines et compteurs d'articles.",
      inputSchema: z.object({}),
    },
    async () => textResult(JSON.stringify(getOverview(), null, 2)),
  );

  server.registerTool(
    "list_domains",
    {
      description:
        "Liste les 5 domaines du catalogue (Technologies, Santé, Énergie, Transport, Société) avec le nombre d'articles.",
      inputSchema: z.object({}),
    },
    async () => textResult(JSON.stringify(listDomains(), null, 2)),
  );

  server.registerTool(
    "search_articles",
    {
      description:
        "Cherche des exploits/articles par mot-clé, domaine, statut (realise|en_developpement|futur_possible) ou type (achievement|future). Renvoie des cartes article en markdown.",
      inputSchema: z.object({
        query: z
          .string()
          .max(120)
          .optional()
          .describe("Mot-clé libre (ex: CRISPR, fusion, Paris)"),
        domain: z
          .string()
          .max(40)
          .optional()
          .describe("Domaine : Technologies, Santé, Énergie, Transport, Société"),
        status: z
          .string()
          .max(40)
          .optional()
          .describe("realise | en_developpement | futur_possible"),
        kind: z
          .enum(["achievement", "future"])
          .optional()
          .describe("achievement = 2006-2026, future = 2026-2046"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(75)
          .optional()
          .describe("Nombre max de résultats (défaut 20)"),
      }),
    },
    async (args) => {
      const results = searchArticles(args);
      if (results.length === 0) {
        return textResult("Aucun article trouvé pour ces critères.");
      }
      return textResult(
        `${results.length} article(s) :\n\n${formatArticleCards(results)}`,
      );
    },
  );

  server.registerTool(
    "get_article",
    {
      description:
        "Retourne un exploit complet sous forme d'article markdown (titre, métadonnées, description, sources) à partir de son id (ex: tech-r04, sante-f02).",
      inputSchema: z.object({
        id: z
          .string()
          .min(1)
          .max(40)
          .describe("Identifiant de l'article, ex: tech-r04"),
      }),
    },
    async ({ id }) => {
      const article = getArticleById(id);
      if (!article) {
        return textResult(
          `Article introuvable pour « ${id} ». Utilisez search_articles pour trouver un id.`,
          true,
        );
      }
      return textResult(formatArticle(article));
    },
  );

  server.registerTool(
    "list_articles",
    {
      description:
        "Liste les articles d'un domaine (cartes markdown). Filtre optionnel achievement|future.",
      inputSchema: z.object({
        domain: z
          .string()
          .min(1)
          .max(40)
          .describe("Domaine : Technologies, Santé, Énergie, Transport, Société"),
        kind: z
          .enum(["achievement", "future"])
          .optional()
          .describe("Limiter aux réalisations ou aux projections"),
      }),
    },
    async ({ domain, kind }) => {
      const results = searchArticles({ domain, kind, limit: 75 });
      if (results.length === 0) {
        const names = listDomains()
          .map((d) => d.name)
          .join(", ");
        return textResult(
          `Aucun article pour « ${domain} ». Domaines : ${names}.`,
          true,
        );
      }
      return textResult(
        `${results.length} article(s) — ${domain}${kind ? ` (${kind})` : ""} :\n\n${formatArticleCards(results)}`,
      );
    },
  );

  return server;
}

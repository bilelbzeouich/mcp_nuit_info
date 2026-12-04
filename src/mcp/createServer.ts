import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  formatProdLink,
  listProdLinks,
  resolveProdLink,
} from "../services/links.js";
import {
  formatExhibit,
  formatExhibitCards,
  getExhibitById,
  getOverview,
  listWorlds,
  searchExhibits,
} from "../services/store.js";
import { siteBaseUrl } from "../services/website.js";

function textResult(text: string, isError = false) {
  return {
    content: [{ type: "text" as const, text }],
    ...(isError ? { isError: true } : {}),
  };
}

/**
 * Fresh MCP server instance per connection/request (stateless HTTP).
 * Tools read live content from the Atlas SPA (mainchallenge-fawn.vercel.app).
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
        "Vue d'ensemble de « 2046 — L’Atlas des possibles » : compteurs, mondes, plage d’années, liens prod.",
      inputSchema: z.object({}),
    },
    async () => {
      const overview = await getOverview();
      return textResult(
        [
          JSON.stringify(overview, null, 2),
          "",
          `Ouvrir : ${overview.website}/`,
          `Chronologie : ${overview.chronologieUrl}`,
          `Exemple : ${siteBaseUrl()}/#/chronologie/2020/polio`,
        ].join("\n"),
      );
    },
  );

  server.registerTool(
    "list_worlds",
    {
      description:
        "Liste les 6 mondes de l’Atlas (Le Vivant, L’Intelligence, La Planète, La Transformation, L’Inconnu, L’Humanité) avec liens prod.",
      inputSchema: z.object({}),
    },
    async () => {
      const worlds = await listWorlds();
      return textResult(
        [
          JSON.stringify(worlds, null, 2),
          "",
          ...worlds.map((w) => `- [${w.name}](${w.url})`),
        ].join("\n"),
      );
    },
  );

  server.registerTool(
    "search_exhibits",
    {
      description:
        "Cherche des fiches chronologie (ex: polio, CRISPR, fusion, Paris) par mot-clé, monde, année ou statut (histoire|plausible|recherche|imagine|question). Renvoie cartes + liens /#/chronologie/{year}/{id}.",
      inputSchema: z.object({
        query: z
          .string()
          .max(120)
          .optional()
          .describe("Mot-clé libre (ex: polio, CRISPR, trou noir)"),
        world: z
          .string()
          .max(40)
          .optional()
          .describe("Monde : vivant, intelligence, planete, transformation, inconnu, humanite"),
        year: z.number().int().min(2000).max(2050).optional().describe("Année"),
        evidence: z
          .string()
          .max(40)
          .optional()
          .describe("histoire | plausible | recherche | imagine | question"),
        limit: z.number().int().min(1).max(50).optional().describe("Max résultats"),
      }),
    },
    async (args) => {
      const results = await searchExhibits(args);
      if (results.length === 0) {
        return textResult("Aucune fiche trouvée pour ces critères.");
      }
      return textResult(
        `${results.length} fiche(s) :\n\n${formatExhibitCards(results)}`,
      );
    },
  );

  server.registerTool(
    "get_exhibit",
    {
      description:
        "Retourne une fiche complète (markdown) + lien prod direct. Exemple id=polio → https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio",
      inputSchema: z.object({
        id: z
          .string()
          .min(1)
          .max(40)
          .describe("Identifiant de la fiche, ex: polio, crispr, mrna, paris"),
      }),
    },
    async ({ id }) => {
      const exhibit = await getExhibitById(id);
      if (!exhibit) {
        return textResult(
          `Fiche introuvable pour « ${id} ». Utilisez search_exhibits pour trouver un id.`,
          true,
        );
      }
      return textResult(formatExhibit(exhibit));
    },
  );

  server.registerTool(
    "list_exhibits",
    {
      description:
        "Liste les fiches d’un monde (cartes + liens prod). Filtre optionnel par année.",
      inputSchema: z.object({
        world: z
          .string()
          .min(1)
          .max(40)
          .describe("Monde : vivant, humanite, planete, …"),
        year: z.number().int().min(2000).max(2050).optional(),
      }),
    },
    async ({ world, year }) => {
      const results = await searchExhibits({ world, year, limit: 50 });
      if (results.length === 0) {
        const names = (await listWorlds()).map((w) => w.id).join(", ");
        return textResult(
          `Aucune fiche pour « ${world} ». Mondes : ${names}.`,
          true,
        );
      }
      return textResult(
        `${results.length} fiche(s) — ${world}${year ? ` / ${year}` : ""} :\n\n${formatExhibitCards(results)}`,
      );
    },
  );

  server.registerTool(
    "get_site_link",
    {
      description:
        "Renvoie un lien direct vers une page prod de l’Atlas (accueil, chronologie, mondes, ou fiche type polio/2020). Sans topic : liste. Accepte aussi un chemin chronologie/2020/polio.",
      inputSchema: z.object({
        topic: z
          .string()
          .max(120)
          .optional()
          .describe("Ex: polio, chronologie, humanite, crispr, chronologie/2020/polio"),
      }),
    },
    async ({ topic }) => {
      if (!topic?.trim()) {
        const links = await listProdLinks();
        return textResult(
          [`Liens directs — ${siteBaseUrl()}`, "", ...links.map(formatProdLink)].join(
            "\n",
          ),
        );
      }

      const { match, alternatives, website } = await resolveProdLink(topic);
      if (!match) {
        return textResult(
          [
            `Aucune page exacte pour « ${topic} » sur ${website}.`,
            "Suggestions :",
            ...alternatives.map(formatProdLink),
          ].join("\n"),
          true,
        );
      }

      return textResult(
        [
          `Lien prod : ${match.url}`,
          `Titre : ${match.title}`,
          `Kind : ${match.kind}`,
          "",
          formatProdLink(match),
          alternatives.length
            ? `\nAlternatives :\n${alternatives.map(formatProdLink).join("\n")}`
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
    },
  );

  return server;
}

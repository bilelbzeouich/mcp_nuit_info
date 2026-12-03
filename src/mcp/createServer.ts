import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  createContactRequest,
  findExperts,
  getAgencyByCity,
  getOverview,
  listAgencies,
  listContactRequests,
  phishingAwarenessTip,
  searchServices,
} from "../services/store.js";

function textResult(text: string, isError = false) {
  return {
    content: [{ type: "text" as const, text }],
    ...(isError ? { isError: true } : {}),
  };
}

/**
 * Fresh MCP server instance per connection/request (stateless HTTP).
 * Tools read/write the same in-memory site data as the REST API.
 */
export function createCyberGMcpServer(): McpServer {
  const server = new McpServer({
    name: "cyberg-mcp",
    version: "1.0.0",
  });

  server.registerTool(
    "get_company_overview",
    {
      description:
        "Présente CyberG : positionnement, stats (3 agences, 30 experts, 450 clients), thèmes IA/API/MCP et hub Campus Saint Denis.",
      inputSchema: z.object({}),
    },
    async () => {
      const overview = getOverview();
      return textResult(JSON.stringify(overview, null, 2));
    },
  );

  server.registerTool(
    "search_services",
    {
      description:
        "Cherche dans le catalogue de services CyberG (infogérance, cybersécurité, ERP/CRM, télécom, formation, impression, IA). Utilise une requête libre en français ou anglais.",
      inputSchema: z.object({
        query: z
          .string()
          .max(120)
          .describe("Mot-clé ou besoin (ex: phishing, ERP, MCP, fibre)"),
      }),
    },
    async ({ query }) => {
      const results = searchServices(query);
      if (results.length === 0) {
        return textResult(`Aucun service trouvé pour « ${query} ».`);
      }
      return textResult(
        JSON.stringify(
          results.map((s) => ({
            id: s.id,
            name: s.name,
            category: s.category,
            summary: s.summary,
          })),
          null,
          2,
        ),
      );
    },
  );

  server.registerTool(
    "get_agency",
    {
      description:
        "Retourne les infos d'une agence CyberG (Annonay, Valence ou Stiring-Wendel) : adresse, téléphone, email, spécialités.",
      inputSchema: z.object({
        city: z
          .string()
          .min(1)
          .max(80)
          .describe("Ville de l'agence : Annonay, Valence ou Stiring-Wendel"),
      }),
    },
    async ({ city }) => {
      const agency = getAgencyByCity(city);
      if (!agency) {
        const cities = listAgencies()
          .map((a) => a.city)
          .join(", ");
        return textResult(
          `Agence introuvable pour « ${city} ». Villes disponibles : ${cities}.`,
          true,
        );
      }
      return textResult(JSON.stringify(agency, null, 2));
    },
  );

  server.registerTool(
    "find_experts",
    {
      description:
        "Liste un échantillon d'experts CyberG, filtrable par compétence, rôle ou agence (ex: MCP, pentest, VoIP).",
      inputSchema: z.object({
        filter: z
          .string()
          .max(80)
          .optional()
          .describe("Filtre optionnel : skill, rôle ou id d'agence"),
      }),
    },
    async ({ filter }) => {
      const matches = findExperts(filter);
      if (matches.length === 0) {
        return textResult(`Aucun expert trouvé pour « ${filter ?? ""} ».`);
      }
      return textResult(JSON.stringify(matches, null, 2));
    },
  );

  server.registerTool(
    "create_contact_request",
    {
      description:
        "ACTION : enregistre une demande de contact / lead sur le site CyberG (pas une simple lecture). Nécessite confirm=true. Les champs sont validés et filtrés contre l'injection.",
      inputSchema: z.object({
        name: z.string().min(1).max(80).describe("Nom du contact"),
        email: z.string().email().max(120).describe("Email professionnel"),
        company: z.string().min(1).max(120).describe("Organisation"),
        interest: z
          .string()
          .min(1)
          .max(120)
          .describe("Service ou sujet d'intérêt (ex: cybersécurité, IA)"),
        message: z.string().min(1).max(1000).describe("Message court"),
        agencyPreference: z
          .string()
          .max(80)
          .optional()
          .describe("Agence souhaitée : Annonay, Valence ou Stiring-Wendel"),
        confirm: z
          .boolean()
          .describe("Doit être true pour confirmer l'écriture sur le site"),
      }),
    },
    async (args) => {
      const result = createContactRequest(args);
      if (!result.ok) {
        return textResult(result.error, true);
      }
      return textResult(
        `Demande enregistrée sur CyberG.\n${JSON.stringify(result.request, null, 2)}\nTotal leads en mémoire : ${listContactRequests().length}`,
      );
    },
  );

  server.registerTool(
    "phishing_awareness_check",
    {
      description:
        "Bonus CyberG : analyse un objet d'email suspect et renvoie des conseils anti-hameçonnage (démo sensibilisation, pas un vrai scan réseau).",
      inputSchema: z.object({
        subjectLine: z
          .string()
          .max(160)
          .describe("Objet ou extrait d'un mail douteux à analyser"),
      }),
    },
    async ({ subjectLine }) => {
      return textResult(phishingAwarenessTip(subjectLine));
    },
  );

  return server;
}

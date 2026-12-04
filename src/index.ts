import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createCyberGMcpServer } from "./mcp/createServer.js";
import { apiRouter } from "./routes/api.js";
import { getSiteSnapshot, siteBaseUrl } from "./services/website.js";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const MCP_API_KEY = process.env.MCP_API_KEY;
const ALLOWED_HOSTS = process.env.ALLOWED_HOSTS
  ?.split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const app = createMcpExpressApp({
  host: HOST,
  ...(ALLOWED_HOSTS?.length ? { allowedHosts: ALLOWED_HOSTS } : {}),
});

function checkMcpAuth(
  req: { headers: Record<string, unknown> },
  res: { status: (code: number) => { json: (body: unknown) => void } },
): boolean {
  if (!MCP_API_KEY) return true;

  const header = req.headers.authorization;
  const token =
    typeof header === "string" && header.startsWith("Bearer ")
      ? header.slice("Bearer ".length).trim()
      : undefined;

  if (token !== MCP_API_KEY) {
    res.status(401).json({
      error: "Unauthorized",
      hint: "Provide Authorization: Bearer <MCP_API_KEY>",
    });
    return false;
  }
  return true;
}

app.get("/", (_req, res) => {
  res.json({
    name: "CyberG MCP",
    challenge: "IA qu'à demander",
    atlas: "2046 — L’Atlas des possibles",
    website: siteBaseUrl(),
    example: `${siteBaseUrl()}/#/chronologie/2020/polio`,
    message:
      "API REST + MCP Streamable HTTP. Données live depuis le site prod Atlas (pas de JSON local).",
    endpoints: {
      health: "GET /api/health",
      overview: "GET /api/overview",
      worlds: "GET /api/worlds",
      exhibits: "GET /api/exhibits?q=&world=&year=&evidence=",
      exhibit: "GET /api/exhibits/:id?format=md",
      links: "GET /api/links?q=  |  GET /api/links/:topic",
      cacheRefresh: "POST /api/cache/refresh",
      mcp: "POST /mcp",
    },
    mcpTools: [
      "get_overview",
      "list_worlds",
      "search_exhibits",
      "get_exhibit",
      "list_exhibits",
      "get_site_link",
    ],
  });
});

app.use("/api", apiRouter);

app.post("/mcp", async (req, res) => {
  if (!checkMcpAuth(req, res)) return;

  const server = createCyberGMcpServer();
  const transport = new NodeStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "MCP handler error" });
    }
  }
});

app.get("/mcp", (_req, res) => {
  res.status(405).json({
    error: "Method Not Allowed",
    hint: "Use POST /mcp with Streamable HTTP (stateless mode).",
  });
});

app.listen(PORT, HOST, () => {
  console.log(`CyberG API + MCP listening on http://${HOST}:${PORT}`);
  console.log(`Local:   http://127.0.0.1:${PORT}`);
  console.log(`MCP:     POST http://127.0.0.1:${PORT}/mcp`);
  console.log(`Source:  ${siteBaseUrl()}`);
  console.log(`Example: ${siteBaseUrl()}/#/chronologie/2020/polio`);
  if (HOST === "0.0.0.0" || HOST === "::") {
    console.log("Public bind enabled — use LAN IP or a tunnel.");
  }
  if (MCP_API_KEY) {
    console.log("MCP_API_KEY is set — Bearer auth required on /mcp");
  } else {
    console.log("Warning: MCP_API_KEY unset — /mcp is open.");
  }

  void getSiteSnapshot()
    .then((site) => {
      const polio = site.exhibits.find((e) => e.id === "polio");
      console.log(
        `Atlas cache ready: ${site.exhibits.length} fiches, ${site.worlds.length} mondes`,
      );
      if (polio) console.log(`Polio link: ${polio.url}`);
    })
    .catch((err) => {
      console.error("Failed to warm Atlas cache:", err);
    });
});

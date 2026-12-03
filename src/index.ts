import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createCyberGMcpServer } from "./mcp/createServer.js";
import { apiRouter } from "./routes/api.js";

const PORT = Number(process.env.PORT ?? 3000);
/** Bind all interfaces by default so LAN / tunnel clients can reach the API + MCP. */
const HOST = process.env.HOST ?? "0.0.0.0";
const MCP_API_KEY = process.env.MCP_API_KEY;
/** Optional comma-separated Host allowlist (e.g. localhost,127.0.0.1,myapp.example.com). */
const ALLOWED_HOSTS = process.env.ALLOWED_HOSTS
  ?.split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const app = createMcpExpressApp({
  host: HOST,
  // Only enable Host checks when explicitly configured — otherwise public Host headers work.
  ...(ALLOWED_HOSTS?.length ? { allowedHosts: ALLOWED_HOSTS } : {}),
});

/** Optional shared-secret gate for MCP (set MCP_API_KEY in env). */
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
    name: "CyberG",
    challenge: "IA qu'à demander",
    theme: ["IA", "interopérabilité", "API", "MCP"],
    message:
      "Site + API REST + serveur MCP Streamable HTTP. Les tools MCP utilisent les mêmes données que /api.",
    endpoints: {
      health: "GET /api/health",
      overview: "GET /api/overview",
      agencies: "GET /api/agencies",
      services: "GET /api/services?q=",
      experts: "GET /api/experts?q=",
      contacts: "GET|POST /api/contacts",
      mcp: "POST /mcp",
    },
    mcpTools: [
      "get_company_overview",
      "search_services",
      "get_agency",
      "find_experts",
      "create_contact_request",
      "phishing_awareness_check",
    ],
  });
});

app.use("/api", apiRouter);

/**
 * Stateless Streamable HTTP MCP endpoint (official Express + Node transport pattern).
 * @see https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server
 */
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
  if (HOST === "0.0.0.0" || HOST === "::") {
    console.log("Public bind enabled — use your machine LAN IP or a tunnel (ngrok, cloudflared).");
  }
  if (MCP_API_KEY) {
    console.log("MCP_API_KEY is set — Bearer auth required on /mcp");
  } else {
    console.log("Warning: MCP_API_KEY unset — /mcp is open. Set it for public exposure.");
  }
});

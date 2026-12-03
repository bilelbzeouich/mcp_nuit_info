import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createCyberGMcpServer } from "./mcp/createServer.js";
import { apiRouter } from "./routes/api.js";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "127.0.0.1";
const MCP_API_KEY = process.env.MCP_API_KEY;

const app = createMcpExpressApp({
  host: HOST,
  allowedHosts: HOST === "0.0.0.0" || HOST === "::"
    ? ["localhost", "127.0.0.1", "[::1]"]
    : undefined,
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
  console.log(`MCP endpoint: POST http://${HOST}:${PORT}/mcp`);
  if (MCP_API_KEY) {
    console.log("MCP_API_KEY is set — Bearer auth required on /mcp");
  }
});

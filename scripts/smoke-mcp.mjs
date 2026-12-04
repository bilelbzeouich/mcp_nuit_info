/**
 * Local smoke test for API + MCP Streamable HTTP (pre-Render checklist).
 * Usage: node scripts/smoke-mcp.mjs [baseUrl]
 */
const base = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");

const headers = {
  Accept: "application/json, text/event-stream",
  "Content-Type": "application/json",
};

function fail(msg) {
  console.error("FAIL:", msg);
  process.exitCode = 1;
}

function ok(msg) {
  console.log("OK  ", msg);
}

async function getJson(path) {
  const res = await fetch(`${base}${path}`);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function mcp(method, params = {}, id = 1) {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method,
      params,
    }),
  });
  const raw = await res.text();
  const dataLine = raw
    .split("\n")
    .find((l) => l.startsWith("data:"));
  if (!dataLine) {
    return { status: res.status, raw, message: null };
  }
  return {
    status: res.status,
    raw,
    message: JSON.parse(dataLine.slice(5).trim()),
  };
}

function toolText(message) {
  return message?.result?.content?.map((c) => c.text).join("\n") ?? "";
}

const expectedTools = [
  "get_overview",
  "list_worlds",
  "search_exhibits",
  "get_exhibit",
  "list_exhibits",
  "get_site_link",
];

console.log(`Smoke test → ${base}\n`);

// --- REST ---
{
  const { status, body } = await getJson("/api/health");
  if (status === 200 && body.ok && body.exhibits >= 20) {
    ok(`GET /api/health (${body.exhibits} exhibits, ${body.worlds} worlds)`);
  } else fail(`GET /api/health → ${status} ${JSON.stringify(body)}`);
}

{
  const { status, body } = await getJson("/api/exhibits/polio");
  const url = body?.url || "";
  if (
    status === 200 &&
    body.id === "polio" &&
    url.includes("#/chronologie/2020/polio")
  ) {
    ok(`GET /api/exhibits/polio → ${url}`);
  } else fail(`GET /api/exhibits/polio → ${status} ${JSON.stringify(body)}`);
}

{
  const { status, body } = await getJson("/api/links/polio");
  const url = body?.match?.url || "";
  if (status === 200 && url.includes("#/chronologie/2020/polio")) {
    ok(`GET /api/links/polio → ${url}`);
  } else fail(`GET /api/links/polio → ${status} ${JSON.stringify(body)}`);
}

{
  const { status, body } = await getJson("/api/exhibits?q=polio");
  const ids = Array.isArray(body) ? body.map((e) => e.id) : [];
  if (status === 200 && ids.includes("polio") && !ids.includes("mrna")) {
    ok(`GET /api/exhibits?q=polio → ${ids.join(", ")}`);
  } else if (status === 200 && ids.includes("polio")) {
    ok(`GET /api/exhibits?q=polio → ${ids.join(", ")} (extra matches ok)`);
  } else fail(`GET /api/exhibits?q=polio → ${status} ${JSON.stringify(body)}`);
}

// --- MCP ---
{
  const { status, message } = await mcp("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "smoke", version: "1.0" },
  });
  const name = message?.result?.serverInfo?.name;
  if (status === 200 && name === "cyberg-mcp") {
    ok(`MCP initialize → ${name}`);
  } else fail(`MCP initialize → ${status} ${JSON.stringify(message)}`);
}

{
  const { status, message } = await mcp("tools/list", {}, 2);
  const names = (message?.result?.tools || []).map((t) => t.name).sort();
  const missing = expectedTools.filter((t) => !names.includes(t));
  if (status === 200 && missing.length === 0) {
    ok(`MCP tools/list → ${names.join(", ")}`);
  } else fail(`MCP tools/list missing ${missing.join(", ")} got ${names}`);
}

{
  const { status, message } = await mcp(
    "tools/call",
    { name: "get_exhibit", arguments: { id: "polio" } },
    3,
  );
  const text = toolText(message);
  if (
    status === 200 &&
    text.includes("chronologie/2020/polio") &&
    text.includes("Afrique")
  ) {
    ok("MCP get_exhibit(polio) includes deep link");
  } else fail(`MCP get_exhibit(polio) → ${text.slice(0, 200)}`);
}

{
  const { status, message } = await mcp(
    "tools/call",
    { name: "get_site_link", arguments: { topic: "polio" } },
    4,
  );
  const text = toolText(message);
  if (status === 200 && text.includes("chronologie/2020/polio")) {
    ok("MCP get_site_link(polio) → prod URL");
  } else fail(`MCP get_site_link(polio) → ${text.slice(0, 200)}`);
}

{
  const { status, message } = await mcp(
    "tools/call",
    { name: "search_exhibits", arguments: { query: "CRISPR" } },
    5,
  );
  const text = toolText(message);
  if (status === 200 && /crispr/i.test(text) && text.includes("#/chronologie/")) {
    ok("MCP search_exhibits(CRISPR) returns linked cards");
  } else fail(`MCP search_exhibits(CRISPR) → ${text.slice(0, 200)}`);
}

{
  const { status, message } = await mcp("tools/call", { name: "get_overview", arguments: {} }, 6);
  const text = toolText(message);
  if (status === 200 && text.includes("Atlas") && text.includes("mainchallenge-fawn")) {
    ok("MCP get_overview");
  } else fail(`MCP get_overview → ${text.slice(0, 200)}`);
}

if (process.exitCode) {
  console.log("\nResult: FAILED — fix before Render deploy");
  process.exit(1);
}
console.log("\nResult: PASSED — safe to deploy to Render");
console.log("Render tips: build=`npm install && npm run build`  start=`npm start`  env PORT (auto) + CYBERG_SITE_URL");

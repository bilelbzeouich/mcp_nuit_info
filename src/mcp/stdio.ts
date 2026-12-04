import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createCyberGMcpServer } from "./createServer.js";

serveStdio(() => createCyberGMcpServer());

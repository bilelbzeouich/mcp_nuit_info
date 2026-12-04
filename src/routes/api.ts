import { Router } from "express";
import { listProdLinks, resolveProdLink } from "../services/links.js";
import {
  formatExhibit,
  getExhibitById,
  getOverview,
  listExhibits,
  listWorlds,
  searchExhibits,
} from "../services/store.js";
import { clearSiteCache, getSiteSnapshot, siteBaseUrl } from "../services/website.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res) => {
  try {
    const site = await getSiteSnapshot();
    res.json({
      ok: true,
      service: "cyberg",
      challenge: "IA qu'à demander / Atlas 2046",
      source: siteBaseUrl(),
      exhibits: site.exhibits.length,
      worlds: site.worlds.length,
      example: `${siteBaseUrl()}/#/chronologie/2020/polio`,
      cachedAt: new Date(site.fetchedAt).toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      ok: false,
      service: "cyberg",
      source: siteBaseUrl(),
      error: error instanceof Error ? error.message : "site unreachable",
    });
  }
});

apiRouter.get("/overview", async (_req, res) => {
  try {
    res.json(await getOverview());
  } catch (error) {
    res.status(502).json({
      error: "Impossible de lire l’Atlas",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.get("/worlds", async (_req, res) => {
  try {
    res.json(await listWorlds());
  } catch (error) {
    res.status(502).json({
      error: "Impossible de lire l’Atlas",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.get("/exhibits", async (req, res) => {
  try {
    const query = typeof req.query.q === "string" ? req.query.q : undefined;
    const world =
      typeof req.query.world === "string" ? req.query.world : undefined;
    const evidence =
      typeof req.query.evidence === "string" ? req.query.evidence : undefined;
    const year =
      typeof req.query.year === "string" ? Number(req.query.year) : undefined;
    const limit =
      typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;

    if (!query && !world && !evidence && year == null) {
      res.json(await listExhibits());
      return;
    }

    res.json(await searchExhibits({ query, world, evidence, year, limit }));
  } catch (error) {
    res.status(502).json({
      error: "Impossible de lire l’Atlas",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.get("/exhibits/:id", async (req, res) => {
  try {
    const exhibit = await getExhibitById(req.params.id);
    if (!exhibit) {
      res.status(404).json({ error: "Fiche introuvable" });
      return;
    }
    if (req.query.format === "md") {
      res.type("text/markdown").send(formatExhibit(exhibit));
      return;
    }
    res.json(exhibit);
  } catch (error) {
    res.status(502).json({
      error: "Impossible de lire l’Atlas",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.get("/links", async (req, res) => {
  try {
    const topic = typeof req.query.q === "string" ? req.query.q : undefined;
    if (topic?.trim()) {
      res.json(await resolveProdLink(topic));
      return;
    }
    res.json({
      website: siteBaseUrl(),
      links: await listProdLinks(),
    });
  } catch (error) {
    res.status(502).json({
      error: "Impossible de résoudre les liens prod",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.get("/links/:topic", async (req, res) => {
  try {
    const resolved = await resolveProdLink(req.params.topic);
    if (!resolved.match) {
      res.status(404).json(resolved);
      return;
    }
    res.json(resolved);
  } catch (error) {
    res.status(502).json({
      error: "Impossible de résoudre les liens prod",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

apiRouter.post("/cache/refresh", async (_req, res) => {
  clearSiteCache();
  try {
    const site = await getSiteSnapshot(true);
    res.json({
      ok: true,
      source: siteBaseUrl(),
      exhibits: site.exhibits.length,
      worlds: site.worlds.length,
      example: `${siteBaseUrl()}/#/chronologie/2020/polio`,
      cachedAt: new Date(site.fetchedAt).toISOString(),
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

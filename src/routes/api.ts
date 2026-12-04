import { Router } from "express";
import {
  formatArticle,
  getArticleById,
  getOverview,
  listDomains,
  searchArticles,
} from "../services/store.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, service: "cyberg", catalog: "exploits-2006-2046" });
});

apiRouter.get("/overview", (_req, res) => {
  res.json(getOverview());
});

apiRouter.get("/domains", (_req, res) => {
  res.json(listDomains());
});

apiRouter.get("/articles", (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q : undefined;
  const domain =
    typeof req.query.domain === "string" ? req.query.domain : undefined;
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const kindRaw = typeof req.query.kind === "string" ? req.query.kind : undefined;
  const kind =
    kindRaw === "achievement" || kindRaw === "future" ? kindRaw : undefined;
  const limit =
    typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;

  res.json(searchArticles({ query, domain, status, kind, limit }));
});

apiRouter.get("/articles/:id", (req, res) => {
  const article = getArticleById(req.params.id);
  if (!article) {
    res.status(404).json({ error: "Article introuvable" });
    return;
  }

  if (req.query.format === "md") {
    res.type("text/markdown").send(formatArticle(article));
    return;
  }

  res.json(article);
});

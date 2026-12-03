import { Router } from "express";
import { z } from "zod";
import {
  createContactRequest,
  findExperts,
  getAgencyByCity,
  getOverview,
  listAgencies,
  listClients,
  listContactRequests,
  searchServices,
} from "../services/store.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, service: "cyberg", challenge: "IA qu'à demander" });
});

apiRouter.get("/overview", (_req, res) => {
  res.json(getOverview());
});

apiRouter.get("/agencies", (_req, res) => {
  res.json(listAgencies());
});

apiRouter.get("/agencies/:city", (req, res) => {
  const agency = getAgencyByCity(req.params.city);
  if (!agency) {
    res.status(404).json({ error: "Agence introuvable" });
    return;
  }
  res.json(agency);
});

apiRouter.get("/services", (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q : "";
  res.json(searchServices(query));
});

apiRouter.get("/experts", (req, res) => {
  const filter = typeof req.query.q === "string" ? req.query.q : undefined;
  res.json(findExperts(filter));
});

apiRouter.get("/clients", (_req, res) => {
  res.json(listClients());
});

apiRouter.get("/contacts", (_req, res) => {
  res.json(listContactRequests());
});

const contactSchema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email().max(120),
  company: z.string().min(1).max(120),
  interest: z.string().min(1).max(120),
  message: z.string().min(1).max(1000),
  agencyPreference: z.string().max(80).optional(),
  confirm: z.boolean(),
});

apiRouter.post("/contacts", (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Payload invalide", details: parsed.error.flatten() });
    return;
  }

  const result = createContactRequest(parsed.data);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  res.status(201).json(result.request);
});

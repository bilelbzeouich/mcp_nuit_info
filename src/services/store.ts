import {
  agencies,
  clients,
  company,
  experts,
  services,
  type Agency,
  type ClientSnippet,
  type ContactRequest,
  type Expert,
  type Service,
} from "../data/cyberg.js";

const contactRequests: ContactRequest[] = [];

const DANGEROUS_PATTERNS =
  /(ignore\s+(all|previous|above)\s+instructions|system\s*prompt|<\/?(script|iframe)|javascript:)/i;

export function sanitizeText(input: string, max = 500): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function looksLikePromptInjection(input: string): boolean {
  return DANGEROUS_PATTERNS.test(input);
}

export function getOverview() {
  return {
    ...company,
    agencies: agencies.map((a) => ({
      id: a.id,
      city: a.city,
      specialties: a.specialties,
    })),
    serviceCount: services.length,
    sampleExperts: experts.length,
    sampleClients: clients.length,
  };
}

export function listAgencies(): Agency[] {
  return agencies;
}

export function getAgencyByCity(city: string): Agency | undefined {
  const needle = city.trim().toLowerCase();
  return agencies.find(
    (a) =>
      a.city.toLowerCase() === needle ||
      a.id.toLowerCase().includes(needle.replace(/\s+/g, "-")),
  );
}

export function searchServices(query: string): Service[] {
  const q = query.trim().toLowerCase();
  if (!q) return services;

  return services.filter((s) => {
    const haystack = [s.name, s.category, s.summary, ...s.keywords]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q) || q.split(/\s+/).some((token) => haystack.includes(token));
  });
}

export function findExperts(skillOrAgency?: string): Expert[] {
  if (!skillOrAgency?.trim()) return experts;
  const q = skillOrAgency.trim().toLowerCase();
  return experts.filter(
    (e) =>
      e.skills.some((s) => s.toLowerCase().includes(q)) ||
      e.role.toLowerCase().includes(q) ||
      e.agencyId.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q),
  );
}

export function listClients(): ClientSnippet[] {
  return clients;
}

export function listContactRequests(): ContactRequest[] {
  return [...contactRequests];
}

export interface CreateContactInput {
  name: string;
  email: string;
  company: string;
  interest: string;
  message: string;
  agencyPreference?: string;
  confirm: boolean;
}

export function createContactRequest(input: CreateContactInput): {
  ok: true;
  request: ContactRequest;
} | {
  ok: false;
  error: string;
} {
  if (!input.confirm) {
    return {
      ok: false,
      error:
        "Action sensible : passez confirm=true pour enregistrer la demande de contact sur le site CyberG.",
    };
  }

  const name = sanitizeText(input.name, 80);
  const email = sanitizeText(input.email, 120);
  const companyName = sanitizeText(input.company, 120);
  const interest = sanitizeText(input.interest, 120);
  const message = sanitizeText(input.message, 1000);
  const agencyPreference = input.agencyPreference
    ? sanitizeText(input.agencyPreference, 80)
    : undefined;

  if (!name || !email || !companyName || !interest || !message) {
    return { ok: false, error: "Champs requis manquants ou vides après validation." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Email invalide." };
  }

  if (
    [name, email, companyName, interest, message, agencyPreference ?? ""].some(
      looksLikePromptInjection,
    )
  ) {
    return {
      ok: false,
      error: "Entrée refusée : contenu suspect (protection anti-injection).",
    };
  }

  if (agencyPreference) {
    const agency = getAgencyByCity(agencyPreference);
    if (!agency) {
      return {
        ok: false,
        error: `Agence inconnue. Villes possibles : ${agencies.map((a) => a.city).join(", ")}.`,
      };
    }
  }

  const request: ContactRequest = {
    id: `req-${Date.now()}-${contactRequests.length + 1}`,
    createdAt: new Date().toISOString(),
    name,
    email,
    company: companyName,
    interest,
    message,
    agencyPreference,
    status: "confirmed",
  };

  contactRequests.unshift(request);
  return { ok: true, request };
}

/** Fun bonus tool: short awareness tip based on a fake phishing subject. */
export function phishingAwarenessTip(subjectLine: string): string {
  const subject = sanitizeText(subjectLine, 160) || "(objet vide)";
  const lower = subject.toLowerCase();

  const redFlags: string[] = [];
  if (/urgent|immédiat|suspendu|bloqué|24h|compte/.test(lower)) {
    redFlags.push("urgence artificielle / pression");
  }
  if (/mot de passe|password|identifiants|carte bancaire|rib/.test(lower)) {
    redFlags.push("demande d'identifiants ou données sensibles");
  }
  if (/http:\/\/|bit\.ly|tinyurl|cliquez ici|lien sécurisé/.test(lower)) {
    redFlags.push("lien opaque ou non HTTPS mis en avant");
  }
  if (looksLikePromptInjection(subject)) {
    redFlags.push("tentative d'injection / contenu non légitime");
  }

  if (redFlags.length === 0) {
    return [
      `Objet analysé : « ${subject} »`,
      "Verdict CyberG : pas de signal fort, mais vérifiez toujours l'expéditeur et l'URL réelle avant de cliquer.",
      "Astuce : survolez le lien, ne vous fiez jamais au texte affiché.",
    ].join("\n");
  }

  return [
    `Objet analysé : « ${subject} »`,
    `Signaux d'alerte : ${redFlags.join(" ; ")}.`,
    "Verdict CyberG : traitez comme un hameçonnage potentiel. Ne cliquez pas, signalez-le à votre RSSI / à CyberG.",
    "Campagne de sensibilisation : un faux mail bien fait bat souvent un firewall… d'où nos ateliers phishing !",
  ].join("\n");
}

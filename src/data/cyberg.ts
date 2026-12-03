/**
 * Simple sample data for CyberG — mirrors the site content for the MCP challenge.
 */

export interface Agency {
  id: string;
  city: string;
  region: string;
  address: string;
  phone: string;
  email: string;
  specialties: string[];
}

export interface Service {
  id: string;
  name: string;
  category: string;
  summary: string;
  keywords: string[];
}

export interface Expert {
  id: string;
  name: string;
  role: string;
  agencyId: string;
  skills: string[];
}

export interface ClientSnippet {
  id: string;
  name: string;
  sector: string;
  agencyId: string;
  since: number;
}

export interface ContactRequest {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  company: string;
  interest: string;
  message: string;
  agencyPreference?: string;
  status: "pending" | "confirmed";
}

export const company = {
  name: "CyberG",
  tagline: "IA qu'à demander",
  description:
    "Basé sur Annonay, Valence et Stiring-Wendel, nous accompagnons toutes les organisations, quelles que soient leurs spécificités, avec des solutions justes, adaptées et évolutives.",
  agenciesCount: 3,
  expertsCount: 30,
  clientsCount: 450,
  yearsExperience: 10,
  themes: ["IA", "interopérabilité", "API", "MCP"],
  hub: "Campus Saint Denis",
} as const;

export const agencies: Agency[] = [
  {
    id: "agence-annonay",
    city: "Annonay",
    region: "Auvergne-Rhône-Alpes",
    address: "12 rue de l'Innovation, 07100 Annonay",
    phone: "+33 4 75 00 00 01",
    email: "annonay@cyberg.example",
    specialties: ["Infogérance", "Cybersécurité", "Formation"],
  },
  {
    id: "agence-valence",
    city: "Valence",
    region: "Auvergne-Rhône-Alpes",
    address: "8 avenue des Entreprises, 26000 Valence",
    phone: "+33 4 75 00 00 02",
    email: "valence@cyberg.example",
    specialties: ["Développement ERP/CRM", "IA & Automatisation", "API"],
  },
  {
    id: "agence-stiring",
    city: "Stiring-Wendel",
    region: "Grand Est",
    address: "5 place de la Gare, 57350 Stiring-Wendel",
    phone: "+33 3 87 00 00 03",
    email: "stiring@cyberg.example",
    specialties: ["Téléphonie & Internet", "Impression", "Infrastructure IT"],
  },
];

export const services: Service[] = [
  {
    id: "svc-infogerance",
    name: "Infrastructure IT & Infogérance clé en main",
    category: "Infrastructure",
    summary:
      "Supervision, maintenance et exploitation de votre SI avec un interlocuteur dédié.",
    keywords: ["infogérance", "infrastructure", "serveur", "cloud", "réseau"],
  },
  {
    id: "svc-cyber",
    name: "Cybersécurité, campagne d'hameçonnage & tests d'intrusion",
    category: "Cybersécurité",
    summary:
      "Audits, pentests et sensibilisation phishing pour réduire le risque humain et technique.",
    keywords: ["cyber", "phishing", "hameçonnage", "pentest", "intrusion", "sécurité"],
  },
  {
    id: "svc-dev",
    name: "Développement et maintenance de logiciels sur mesure : ERP, CRM",
    category: "Développement",
    summary:
      "Conception, évolution et maintenance d'applications métier adaptées à votre organisation.",
    keywords: ["erp", "crm", "développement", "logiciel", "sur mesure", "api"],
  },
  {
    id: "svc-telecom",
    name: "Téléphonie & Internet professionnels pour votre entreprise",
    category: "Télécom",
    summary: "Connexivité, VoIP et solutions de communication pour PME et collectivités.",
    keywords: ["téléphonie", "internet", "voip", "fibre", "telecom"],
  },
  {
    id: "svc-formation",
    name: "Formation informatique sur mesure",
    category: "Formation",
    summary: "Sessions adaptées à vos équipes : bureautique, sécurité, outils collaboratifs.",
    keywords: ["formation", "apprentissage", "atelier", "sensibilisation"],
  },
  {
    id: "svc-impression",
    name: "Photocopieurs, impression et dématérialisation pour entreprises",
    category: "Impression",
    summary: "Parc d'impression, GED et dématérialisation des flux documentaires.",
    keywords: ["photocopieur", "impression", "dématérialisation", "ged"],
  },
  {
    id: "svc-ia",
    name: "Intelligence Artificielle & Automatisation pour PME",
    category: "IA",
    summary:
      "Assistants IA, automatisation de processus et intégration MCP / API pour vos outils.",
    keywords: ["ia", "ai", "automatisation", "mcp", "api", "llm", "assistant"],
  },
];

/** Small illustrative subset — not the full 30 experts / 450 clients. */
export const experts: Expert[] = [
  {
    id: "exp-01",
    name: "Léa Martin",
    role: "Consultante cybersécurité",
    agencyId: "agence-annonay",
    skills: ["pentest", "phishing", "SOC"],
  },
  {
    id: "exp-02",
    name: "Karim Benali",
    role: "Architecte logiciels métier",
    agencyId: "agence-valence",
    skills: ["ERP", "CRM", "API"],
  },
  {
    id: "exp-03",
    name: "Sophie Keller",
    role: "Ingénieure IA & automatisation",
    agencyId: "agence-valence",
    skills: ["LLM", "MCP", "RPA"],
  },
  {
    id: "exp-04",
    name: "Thomas Weber",
    role: "Technicien télécoms & réseau",
    agencyId: "agence-stiring",
    skills: ["VoIP", "fibre", "LAN"],
  },
];

export const clients: ClientSnippet[] = [
  {
    id: "cli-01",
    name: "Mairie d'Annonay",
    sector: "Collectivité",
    agencyId: "agence-annonay",
    since: 2018,
  },
  {
    id: "cli-02",
    name: "Valence Industrie SA",
    sector: "Industrie",
    agencyId: "agence-valence",
    since: 2019,
  },
  {
    id: "cli-03",
    name: "Moselle Logistique",
    sector: "Logistique",
    agencyId: "agence-stiring",
    since: 2021,
  },
  {
    id: "cli-04",
    name: "Campus Saint Denis Hub",
    sector: "Éducation / Innovation",
    agencyId: "agence-valence",
    since: 2024,
  },
];

/** Domain types for « 2046 — L’Atlas des possibles ». */

export interface AtlasSource {
  label: string;
  detail?: string;
  url?: string;
}

export interface Exhibit {
  id: string;
  title: string;
  short: string;
  year: number;
  dateLabel: string;
  world: string;
  worldName: string;
  evidence: string;
  evidenceLabel: string;
  archetype: string;
  hook: string;
  challenge: string;
  discovery: string;
  impact: string;
  contributors: string;
  limits: string;
  next: string;
  sources: AtlasSource[];
  /** Direct production URL, e.g. .../#/chronologie/2020/polio */
  url: string;
}

export interface World {
  id: string;
  n: string;
  name: string;
  question: string;
  subjects: string[];
  url: string;
}

export interface AtlasOverview {
  title: string;
  tagline: string;
  description: string;
  website: string;
  chronologieUrl: string;
  exhibitCount: number;
  yearRange: { min: number; max: number };
  worlds: Array<{ id: string; name: string; count: number; url: string }>;
}

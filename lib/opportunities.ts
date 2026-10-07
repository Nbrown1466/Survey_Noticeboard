export const opportunityCategories = [
  "se_busca_musico",
  "ofrezco_servicios",
  "clases",
  "trabajo",
  "proyecto",
] as const;

export type OpportunityCategory = (typeof opportunityCategories)[number];
export type OpportunityStatus = "pending" | "approved" | "rejected";

export const opportunityCategoryLabels: Record<OpportunityCategory, string> = {
  se_busca_musico: "Se busca músico/a",
  ofrezco_servicios: "Ofrezco mis servicios",
  clases: "Clases",
  trabajo: "Trabajo remunerado",
  proyecto: "Proyecto / colaboración",
};

export type OpportunityItem = {
  id: number;
  title: string;
  category: OpportunityCategory;
  skills: string[];
  description: string;
  contact: string;
  compensation?: string;
  location: string;
  availability?: string;
  deadline?: string;
  createdAt: string;
};

export function parseOpportunitySkills(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((skill): skill is string => typeof skill === "string")
      : [];
  } catch {
    return [];
  }
}

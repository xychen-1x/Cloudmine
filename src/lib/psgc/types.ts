export const PSGC_LEVELS = [
  "region",
  "province",
  "special-geographic-area",
  "city",
  "municipality",
  "sub-municipality",
  "barangay",
] as const;

export type PSGCLevel = (typeof PSGC_LEVELS)[number];

export type PSGCParent = {
  code: string;
  name: string;
  type?: string | null;
  cityClass?: string | null;
};

export type PSGCAncestry = {
  region?: PSGCParent | null;
  province?: PSGCParent | null;
  specialGeographicArea?: PSGCParent | null;
  cityMunicipality?: PSGCParent | null;
  subMunicipality?: PSGCParent | null;
};

export type PSGCSearchResult = {
  code: string;
  name: string;
  level: PSGCLevel;
  fullName: string;
  ancestry: PSGCAncestry;
};

export type PSGCArea = {
  code: string;
  name: string;
  level?: PSGCLevel;
  type?: string | null;
  cityClass?: string | null;
  correspondenceCode?: string | null;
};

export type PSGCLocationDetail = {
  data: PSGCArea & { level: PSGCLevel };
  ancestry: PSGCAncestry;
  fullName: string;
};

export type PSGCChildSection = {
  title: string;
  items: PSGCArea[];
};

export function isPSGCCode(value: unknown): value is string {
  return typeof value === "string" && /^\d{10}$/.test(value);
}

export function isPSGCLevel(value: unknown): value is PSGCLevel {
  return typeof value === "string" && PSGC_LEVELS.includes(value as PSGCLevel);
}

function isPSGCParent(value: unknown): value is PSGCParent {
  if (!value || typeof value !== "object") return false;
  const parent = value as Record<string, unknown>;
  return isPSGCCode(parent.code) && typeof parent.name === "string";
}

function isPSGCAncestry(value: unknown, regionRequired: boolean): value is PSGCAncestry {
  if (!value || typeof value !== "object") return false;
  const ancestry = value as Record<string, unknown>;
  const region = ancestry.region;

  if (regionRequired && !isPSGCParent(region)) return false;
  if (region !== null && region !== undefined && !isPSGCParent(region)) return false;

  return [
    "province",
    "specialGeographicArea",
    "cityMunicipality",
    "subMunicipality",
  ].every((key) => {
    const parent = ancestry[key];
    return parent === null || parent === undefined || isPSGCParent(parent);
  });
}

export function isPSGCSearchResult(value: unknown): value is PSGCSearchResult {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    isPSGCCode(item.code) &&
    typeof item.name === "string" &&
    isPSGCLevel(item.level) &&
    typeof item.fullName === "string" &&
    isPSGCAncestry(item.ancestry, item.level !== "region")
  );
}

export function isPSGCArea(value: unknown): value is PSGCArea {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return isPSGCCode(item.code) && typeof item.name === "string";
}

export function isPSGCLocationDetail(value: unknown): value is PSGCLocationDetail {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  if (!result.data || typeof result.data !== "object") return false;
  const area = result.data as Record<string, unknown>;
  return (
    isPSGCArea(area) &&
    isPSGCLevel(area.level) &&
    isPSGCAncestry(result.ancestry, area.level !== "region") &&
    typeof result.fullName === "string"
  );
}

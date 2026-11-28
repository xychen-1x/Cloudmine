import "server-only";

import {
  isPSGCArea,
  isPSGCSearchResult,
  isPSGCLocationDetail,
  type PSGCArea,
  type PSGCChildSection,
  type PSGCLocationDetail,
  type PSGCSearchResult,
  type PSGCLevel,
} from "./types";

const PSGC_API_BASE_URL = "https://psgc.billyjamesramos.com/api/v1";
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_SECONDS = 86_400;

export class PSGCServiceError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "PSGCServiceError";
    this.status = status;
  }
}

function buildUrl(path: string): URL {
  return new URL(path, PSGC_API_BASE_URL + "/");
}

async function fetchJson(path: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      headers: { accept: "application/json" },
      next: { revalidate: CACHE_SECONDS },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new PSGCServiceError(
      timedOut ? "Philippine location directory timed out." : "Philippine location directory is unavailable.",
      timedOut ? 504 : 502,
    );
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new PSGCServiceError("The selected PSGC location was not found.", 404);
    }
    if (response.status === 429) {
      throw new PSGCServiceError("Philippine location search is temporarily rate-limited.", 429);
    }
    throw new PSGCServiceError("Philippine location directory returned an upstream error.", 502);
  }

  try {
    return await response.json();
  } catch {
    throw new PSGCServiceError("Philippine location directory returned invalid data.", 502);
  }
}

function toQuery(values: Record<string, string | number>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) params.set(key, String(value));
  return "?" + params.toString();
}

export async function searchPSGCLocations(query: string): Promise<PSGCSearchResult[]> {
  const normalized = query.trim();
  if (normalized.length < 2 || normalized.length > 80) return [];

  const payload = await fetchJson(
    "search" + toQuery({ q: normalized, limit: 20 }),
  );
  if (!payload || typeof payload !== "object") {
    throw new PSGCServiceError("Philippine location directory returned an invalid search response.");
  }

  const data = (payload as Record<string, unknown>).data;
  if (!Array.isArray(data)) {
    throw new PSGCServiceError("Philippine location directory returned an invalid search response.");
  }

  return data.filter(isPSGCSearchResult).slice(0, 20);
}

export async function getPSGCLocation(code: string): Promise<PSGCLocationDetail> {
  if (!/^\d{10}$/.test(code)) {
    throw new PSGCServiceError("Invalid Philippine Standard Geographic Code.", 404);
  }

  const payload = await fetchJson("codes/" + encodeURIComponent(code));
  if (!isPSGCLocationDetail(payload)) {
    throw new PSGCServiceError("Philippine location directory returned an invalid location record.");
  }
  if (payload.data.code !== code) {
    throw new PSGCServiceError("Philippine location directory returned a mismatched location code.");
  }
  return payload;
}

async function fetchAreaList(path: string): Promise<PSGCArea[]> {
  const payload = await fetchJson(path);
  if (!payload || typeof payload !== "object") {
    throw new PSGCServiceError("Philippine location directory returned an invalid area list.");
  }
  const data = (payload as Record<string, unknown>).data;
  if (!Array.isArray(data)) {
    throw new PSGCServiceError("Philippine location directory returned an invalid area list.");
  }
  return data.filter(isPSGCArea);
}

function withLevel(items: PSGCArea[], level: PSGCLevel): PSGCArea[] {
  return items.map((item) => ({ ...item, level }));
}

function withCityMunicipalityLevels(items: PSGCArea[]): PSGCArea[] {
  return items.map((item) => ({
    ...item,
    level: item.type === "City" ? "city" : "municipality",
  }));
}

export async function getPSGCChildren(
  location: PSGCLocationDetail,
): Promise<PSGCChildSection[]> {
  const code = encodeURIComponent(location.data.code);

  if (location.data.level === "region") {
    const [provinces, independentAreas] = await Promise.all([
      fetchAreaList("regions/" + code + "/provinces" + toQuery({ page: 1, limit: 100 })),
      fetchAreaList(
        "regions/" + code + "/cities-municipalities" +
        toQuery({ page: 1, limit: 2_000, province: "none" }),
      ),
    ]);

    return [
      { title: "Provinces", items: withLevel(provinces, "province") },
      {
        title: "Cities and municipalities outside provinces",
        items: withCityMunicipalityLevels(independentAreas),
      },
    ].filter((section) => section.items.length > 0);
  }

  if (location.data.level === "province") {
    const areas = await fetchAreaList(
      "provinces/" + code + "/cities-municipalities" +
      toQuery({ page: 1, limit: 500 }),
    );
    return [{
      title: "Cities and municipalities",
      items: withCityMunicipalityLevels(areas),
    }];
  }

  if (location.data.level === "city" || location.data.level === "municipality") {
    const barangays = await fetchAreaList(
      "cities-municipalities/" + code + "/barangays" +
      toQuery({ page: 1, limit: 1_000 }),
    );
    return [{ title: "Barangays", items: withLevel(barangays, "barangay") }];
  }

  if (location.data.level === "sub-municipality") {
    const cityMunicipalityCode = location.ancestry.cityMunicipality?.code;
    if (!cityMunicipalityCode) return [];
    const barangays = await fetchAreaList(
      "barangays" + toQuery({
        cityMunicipality: cityMunicipalityCode,
        subMunicipality: location.data.code,
        page: 1,
        limit: 1_000,
      }),
    );
    return [{ title: "Barangays", items: withLevel(barangays, "barangay") }];
  }

  return [];
}

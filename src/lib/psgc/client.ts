import "server-only";

import directoryData from "@/data/psgc-directory-2026-q3.json";
import {
  type PSGCArea,
  type PSGCChildSection,
  type PSGCLevel,
  type PSGCParent,
  type PSGCAncestry,
  type PSGCLocationDetail,
  type PSGCSearchResult,
} from "./types";

type RawBarangay = [name: string, codeOffset: number, subMunicipalityName?: string];
type RawArea = [code: string, name: string, regionIndex: number, independent: number];
type RawCity = [
  code: string,
  name: string,
  areaIndex: number,
  type: "City" | "Mun",
  barangays: RawBarangay[],
];
type Directory = {
  meta: {
    version: string;
    published: string;
    psaReference: string;
    counts: {
      regions: number;
      provinces: number;
      specialGeographicAreas: number;
      cities: number;
      municipalities: number;
      barangays: number;
      subMunicipalities: number;
    };
  };
  regions: Array<[code: string, name: string]>;
  areas: RawArea[];
  cities: RawCity[];
  subMunicipalities: Array<[code: string, name: string, cityCode: string]>;
};

type AreaKind = "province" | "special-geographic-area" | "independent";

type RegionRecord = { code: string; name: string };
type AreaRecord = {
  code: string;
  name: string;
  regionCode: string;
  kind: AreaKind;
  level: PSGCLevel;
  type: "City" | "Mun" | null;
};
type BarangayRecord = {
  code: string;
  name: string;
  cityCode: string;
  subMunicipalityCode: string | null;
};
type CityRecord = {
  code: string;
  name: string;
  areaCode: string;
  type: "City" | "Mun";
  barangays: BarangayRecord[];
};
type SubMunicipalityRecord = {
  code: string;
  name: string;
  cityCode: string;
};

const directory = directoryData as unknown as Directory;
const REGIONS = directory.regions.map(([code, name]) => ({ code, name }));
const REGIONS_BY_CODE = new Map(REGIONS.map((region) => [region.code, region]));
const AREAS_BY_CODE = new Map<string, AreaRecord>();
const CITIES_BY_CODE = new Map<string, CityRecord>();
const BARANGAYS_BY_CODE = new Map<string, BarangayRecord>();
const SUB_MUNICIPALITIES_BY_CODE = new Map<string, SubMunicipalityRecord>();

for (const [code, name, regionIndex, independent] of directory.areas) {
  const region = REGIONS[regionIndex];
  if (!region) throw new Error(`PSGC directory has an invalid region index for ${code}.`);

  if (code === "1999900000") {
    AREAS_BY_CODE.set(code, {
      code, name, regionCode: region.code,
      kind: "special-geographic-area",
      level: "special-geographic-area",
      type: null,
    });
  } else if (independent === 1) {
    const city = directory.cities.find((item) => item[0] === code);
    if (!city) throw new Error(`PSGC directory is missing independent LGU ${code}.`);
    AREAS_BY_CODE.set(code, {
      code, name, regionCode: region.code,
      kind: "independent",
      level: city[3] === "City" ? "city" : "municipality",
      type: city[3],
    });
  } else {
    AREAS_BY_CODE.set(code, {
      code, name, regionCode: region.code,
      kind: "province", level: "province", type: null,
    });
  }
}

for (const [code, name, areaIndex, type, rawBarangays] of directory.cities) {
  const area = directory.areas[areaIndex];
  if (!area) throw new Error(`PSGC directory has an invalid parent index for ${code}.`);

  const barangays = rawBarangays.map(([barangayName, offset, districtName]) => {
    const barangayCode = String(Number(code) + offset).padStart(10, "0");
    const subMunicipalityCode = districtName ? barangayCode.slice(0, 7) + "000" : null;
    const barangay: BarangayRecord = {
      code: barangayCode,
      name: barangayName,
      cityCode: code,
      subMunicipalityCode,
    };
    BARANGAYS_BY_CODE.set(barangayCode, barangay);
    return barangay;
  });

  CITIES_BY_CODE.set(code, {
    code,
    name,
    areaCode: area[0],
    type,
    barangays,
  });
}

for (const [code, name, cityCode] of directory.subMunicipalities) {
  SUB_MUNICIPALITIES_BY_CODE.set(code, { code, name, cityCode });
}

export class PSGCServiceError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "PSGCServiceError";
    this.status = status;
  }
}

function parent(record: { code: string; name: string; type?: string | null }): PSGCParent {
  return { code: record.code, name: record.name, ...(record.type ? { type: record.type } : {}) };
}

function regionForArea(area: AreaRecord): RegionRecord {
  const region = REGIONS_BY_CODE.get(area.regionCode);
  if (!region) throw new Error(`PSGC directory is missing region ${area.regionCode}.`);
  return region;
}

function ancestryForArea(area: AreaRecord): PSGCAncestry {
  const region = regionForArea(area);
  return {
    region: parent(region),
    province: null,
    specialGeographicArea: null,
    cityMunicipality: null,
    subMunicipality: null,
  };
}

function ancestryForCity(city: CityRecord): PSGCAncestry {
  const area = AREAS_BY_CODE.get(city.areaCode);
  if (!area) throw new Error(`PSGC directory is missing parent area ${city.areaCode}.`);

  const ancestry = ancestryForArea(area);
  if (area.kind === "province") ancestry.province = parent(area);
  if (area.kind === "special-geographic-area") {
    ancestry.specialGeographicArea = parent(area);
  }
  return ancestry;
}

function ancestryForBarangay(barangay: BarangayRecord): PSGCAncestry {
  const city = CITIES_BY_CODE.get(barangay.cityCode);
  if (!city) throw new Error(`PSGC directory is missing parent LGU ${barangay.cityCode}.`);

  const ancestry = ancestryForCity(city);
  ancestry.cityMunicipality = parent({ ...city, type: city.type });
  if (barangay.subMunicipalityCode) {
    const subMunicipality = SUB_MUNICIPALITIES_BY_CODE.get(barangay.subMunicipalityCode);
    if (subMunicipality) ancestry.subMunicipality = parent(subMunicipality);
  }
  return ancestry;
}

function cityFullName(city: CityRecord): string {
  const area = AREAS_BY_CODE.get(city.areaCode);
  if (!area) return city.name;
  const region = regionForArea(area);
  const parts = [city.name];
  if (area.kind !== "independent") parts.push(area.name);
  parts.push(region.name);
  return parts.join(", ");
}

function barangayFullName(barangay: BarangayRecord): string {
  const city = CITIES_BY_CODE.get(barangay.cityCode);
  if (!city) return barangay.name;
  const area = AREAS_BY_CODE.get(city.areaCode);
  if (!area) return barangay.name;
  const region = regionForArea(area);
  const parts = [barangay.name];

  if (barangay.subMunicipalityCode) {
    const subMunicipality = SUB_MUNICIPALITIES_BY_CODE.get(barangay.subMunicipalityCode);
    if (subMunicipality) parts.push(subMunicipality.name);
  }
  parts.push(city.name);
  if (area.kind !== "independent") parts.push(area.name);
  parts.push(region.name);
  return parts.join(", ");
}

function resultForRegion(region: RegionRecord): PSGCSearchResult {
  return {
    code: region.code,
    name: region.name,
    level: "region",
    fullName: region.name,
    ancestry: {
      region: null,
      province: null,
      specialGeographicArea: null,
      cityMunicipality: null,
      subMunicipality: null,
    },
  };
}

function resultForArea(area: AreaRecord): PSGCSearchResult {
  if (area.kind === "independent") {
    const city = CITIES_BY_CODE.get(area.code);
    if (!city) throw new Error(`PSGC directory is missing independent LGU ${area.code}.`);
    return resultForCity(city);
  }

  const region = regionForArea(area);
  const level = area.kind === "province" ? "province" : "special-geographic-area";
  const ancestry = ancestryForArea(area);
  return {
    code: area.code,
    name: area.name,
    level,
    fullName: `${area.name}, ${region.name}`,
    ancestry,
  };
}

function resultForCity(city: CityRecord): PSGCSearchResult {
  return {
    code: city.code,
    name: city.name,
    level: city.type === "City" ? "city" : "municipality",
    fullName: cityFullName(city),
    ancestry: ancestryForCity(city),
  };
}

function resultForSubMunicipality(subMunicipality: SubMunicipalityRecord): PSGCSearchResult {
  const city = CITIES_BY_CODE.get(subMunicipality.cityCode);
  if (!city) throw new Error(`PSGC directory is missing parent city ${subMunicipality.cityCode}.`);
  const area = AREAS_BY_CODE.get(city.areaCode);
  if (!area) throw new Error(`PSGC directory is missing parent area ${city.areaCode}.`);
  const region = regionForArea(area);
  const ancestry = ancestryForCity(city);
  ancestry.cityMunicipality = parent({ ...city, type: city.type });
  return {
    code: subMunicipality.code,
    name: subMunicipality.name,
    level: "sub-municipality",
    fullName: [subMunicipality.name, city.name, region.name].join(", "),
    ancestry,
  };
}

function resultForBarangay(barangay: BarangayRecord): PSGCSearchResult {
  return {
    code: barangay.code,
    name: barangay.name,
    level: "barangay",
    fullName: barangayFullName(barangay),
    ancestry: ancestryForBarangay(barangay),
  };
}

function areaChild(area: AreaRecord): PSGCArea {
  return {
    code: area.code,
    name: area.name,
    level: area.level,
    type: area.type,
  };
}

function cityChild(city: CityRecord): PSGCArea {
  return {
    code: city.code,
    name: city.name,
    level: city.type === "City" ? "city" : "municipality",
    type: city.type,
  };
}

function subMunicipalityChild(subMunicipality: SubMunicipalityRecord): PSGCArea {
  return {
    code: subMunicipality.code,
    name: subMunicipality.name,
    level: "sub-municipality",
  };
}

function barangayChild(barangay: BarangayRecord): PSGCArea {
  return { code: barangay.code, name: barangay.name, level: "barangay" };
}

const SEARCH_INDEX: PSGCSearchResult[] = [
  ...REGIONS.map(resultForRegion),
  ...[...AREAS_BY_CODE.values()]
    .filter((area) => area.kind !== "independent")
    .map(resultForArea),
  ...[...CITIES_BY_CODE.values()].map(resultForCity),
  ...[...SUB_MUNICIPALITIES_BY_CODE.values()].map(resultForSubMunicipality),
  ...[...BARANGAYS_BY_CODE.values()].map(resultForBarangay),
];

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export async function searchPSGCLocations(query: string): Promise<PSGCSearchResult[]> {
  const normalized = normalizeSearchText(query);
  if (normalized.length < 2 || normalized.length > 80) return [];

  const matches: Array<{ result: PSGCSearchResult; rank: number; name: string }> = [];
  for (const result of SEARCH_INDEX) {
    const name = normalizeSearchText(result.name);
    // Let common queries such as "Manila" match formal names like "City of Manila"
    // without losing the official display name returned to the user.
    const searchableName = name.replace(/^city of\\s+/, "");
    const searchableQuery = normalized.replace(/^city of\\s+/, "");
    const fullName = normalizeSearchText(result.fullName);
    let rank = -1;

    if (searchableName === searchableQuery) rank = 0;
    else if (searchableName.startsWith(searchableQuery)) rank = 1;
    else if (searchableName.includes(searchableQuery)) rank = 2;
    else if (fullName.includes(normalized)) rank = 3;

    if (rank >= 0) matches.push({ result, rank, name });
  }

  matches.sort((left, right) =>
    left.rank - right.rank ||
    left.name.localeCompare(right.name, "en") ||
    left.result.code.localeCompare(right.result.code),
  );
  return matches.slice(0, 20).map((match) => match.result);
}

export async function getPSGCLocation(code: string): Promise<PSGCLocationDetail> {
  if (!/^\d{10}$/.test(code)) {
    throw new PSGCServiceError("Invalid Philippine Standard Geographic Code.", 404);
  }

  const region = REGIONS_BY_CODE.get(code);
  if (region) {
    const result = resultForRegion(region);
    return {
      data: { code, name: region.name, level: "region" },
      ancestry: result.ancestry,
      fullName: result.fullName,
    };
  }

  const area = AREAS_BY_CODE.get(code);
  if (area && area.kind !== "independent") {
    const result = resultForArea(area);
    return {
      data: { code, name: area.name, level: result.level, type: null },
      ancestry: result.ancestry,
      fullName: result.fullName,
    };
  }

  const city = CITIES_BY_CODE.get(code);
  if (city) {
    const result = resultForCity(city);
    return {
      data: {
        code,
        name: city.name,
        level: result.level,
        type: city.type,
      },
      ancestry: result.ancestry,
      fullName: result.fullName,
    };
  }

  const subMunicipality = SUB_MUNICIPALITIES_BY_CODE.get(code);
  if (subMunicipality) {
    const result = resultForSubMunicipality(subMunicipality);
    return {
      data: { code, name: subMunicipality.name, level: "sub-municipality" },
      ancestry: result.ancestry,
      fullName: result.fullName,
    };
  }

  const barangay = BARANGAYS_BY_CODE.get(code);
  if (barangay) {
    const result = resultForBarangay(barangay);
    return {
      data: { code, name: barangay.name, level: "barangay" },
      ancestry: result.ancestry,
      fullName: result.fullName,
    };
  }

  throw new PSGCServiceError("The selected PSGC location was not found.", 404);
}

export async function getPSGCChildren(
  location: PSGCLocationDetail,
): Promise<PSGCChildSection[]> {
  const { code, level } = location.data;

  if (level === "region") {
    const areaRecords = [...AREAS_BY_CODE.values()].filter((area) => area.regionCode === code);
    const provinces = areaRecords.filter((area) => area.kind === "province").map(areaChild);
    const specialAreas = areaRecords
      .filter((area) => area.kind === "special-geographic-area")
      .map(areaChild);
    const independent = areaRecords
      .filter((area) => area.kind === "independent")
      .map((area) => {
        const city = CITIES_BY_CODE.get(area.code);
        return city ? cityChild(city) : areaChild(area);
      });

    return [
      { title: "Provinces", items: provinces },
      { title: "Special Geographic Areas", items: specialAreas },
      { title: "Cities and municipalities outside provinces", items: independent },
    ].filter((section) => section.items.length > 0);
  }

  if (level === "province" || level === "special-geographic-area") {
    const cities = [...CITIES_BY_CODE.values()]
      .filter((city) => city.areaCode === code)
      .map(cityChild);
    return [{ title: "Cities and municipalities", items: cities }];
  }

  if (level === "city" || level === "municipality") {
    const subMunicipalities = [...SUB_MUNICIPALITIES_BY_CODE.values()]
      .filter((item) => item.cityCode === code)
      .map(subMunicipalityChild);
    if (subMunicipalities.length > 0) {
      return [{ title: "Sub-municipalities", items: subMunicipalities }];
    }

    const city = CITIES_BY_CODE.get(code);
    return city
      ? [{ title: "Barangays", items: city.barangays.map(barangayChild) }]
      : [];
  }

  if (level === "sub-municipality") {
    const barangays = [...BARANGAYS_BY_CODE.values()]
      .filter((barangay) => barangay.subMunicipalityCode === code)
      .map(barangayChild);
    return [{ title: "Barangays", items: barangays }];
  }

  return [];
}

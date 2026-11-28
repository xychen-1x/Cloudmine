import { describe, expect, it } from "vitest";
import {
  isPSGCCode,
  isPSGCSearchResult,
  isPSGCLevel,
} from "@/lib/psgc/types";

describe("PSGC data contracts", () => {
  it("preserves ten-digit PSGC codes and leading zeroes", () => {
    expect(isPSGCCode("0100000000")).toBe(true);
    expect(isPSGCCode("0305403003")).toBe(true);
    expect(isPSGCCode(305403003)).toBe(false);
    expect(isPSGCCode("305403003")).toBe(false);
    expect(isPSGCCode("030540300x")).toBe(false);
  });

  it("accepts a top-level region without a parent region", () => {
    expect(isPSGCSearchResult({
      code: "0300000000",
      name: "Region III (Central Luzon)",
      level: "region",
      fullName: "Region III (Central Luzon)",
      ancestry: {
        region: null,
        province: null,
        specialGeographicArea: null,
        cityMunicipality: null,
        subMunicipality: null,
      },
    })).toBe(true);
  });

  it("accepts a barangay with the complete administrative ancestry", () => {
    expect(isPSGCSearchResult({
      code: "0305403003",
      name: "Batasan",
      level: "barangay",
      fullName: "Batasan, Arayat, Pampanga, Region III (Central Luzon)",
      ancestry: {
        region: { code: "0300000000", name: "Region III (Central Luzon)" },
        province: { code: "0305400000", name: "Pampanga" },
        specialGeographicArea: null,
        cityMunicipality: { code: "0305403000", name: "Arayat", type: "Mun" },
        subMunicipality: null,
      },
    })).toBe(true);
  });

  it("validates the BARMM Special Geographic Area as its own level", () => {
    expect(isPSGCLevel("special-geographic-area")).toBe(true);
    expect(isPSGCSearchResult({
      code: "1999900000",
      name: "Special Geographic Area",
      level: "special-geographic-area",
      fullName: "Special Geographic Area, BARMM",
      ancestry: {
        region: { code: "1900000000", name: "BARMM" },
        province: null,
        specialGeographicArea: null,
        cityMunicipality: null,
        subMunicipality: null,
      },
    })).toBe(true);
  });

  it("rejects a barangay without a disambiguating region", () => {
    expect(isPSGCSearchResult({
      code: "0305403003",
      name: "Batasan",
      level: "barangay",
      fullName: "Batasan",
      ancestry: null,
    })).toBe(false);
  });
});

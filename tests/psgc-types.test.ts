import { describe, expect, it } from "vitest";
import {
  isPSGCCode,
  isPSGCSearchResult,
} from "@/lib/psgc/types";

describe("PSGC data contracts", () => {
  it("treats PSGC codes as ten-character strings and preserves leading zeroes", () => {
    expect(isPSGCCode("0100000000")).toBe(true);
    expect(isPSGCCode("0305403003")).toBe(true);
    expect(isPSGCCode(305403003)).toBe(false);
    expect(isPSGCCode("305403003")).toBe(false);
    expect(isPSGCCode("030540300")).toBe(false);
    expect(isPSGCCode("030540300x")).toBe(false);
  });

  it("accepts a top-level region even when it has no parent region", () => {
    expect(isPSGCSearchResult({
      code: "0300000000",
      name: "Region III (Central Luzon)",
      level: "region",
      fullName: "Region III (Central Luzon)",
      ancestry: {
        region: null,
        province: null,
        cityMunicipality: null,
        subMunicipality: null,
      },
    })).toBe(true);
  });

  it("accepts a barangay result with its full administrative path", () => {
    expect(isPSGCSearchResult({
      code: "0305403003",
      name: "Batasan",
      level: "barangay",
      fullName: "Batasan, Arayat, Pampanga, Region III (Central Luzon)",
      ancestry: {
        region: { code: "0300000000", name: "Region III (Central Luzon)" },
        province: { code: "0305400000", name: "Pampanga" },
        cityMunicipality: { code: "0305403000", name: "Arayat", type: "Mun" },
        subMunicipality: null,
      },
    })).toBe(true);
  });

  it("rejects a non-region result without a disambiguating regional path", () => {
    expect(isPSGCSearchResult({
      code: "0305403003",
      name: "Batasan",
      level: "barangay",
      fullName: "Batasan",
      ancestry: null,
    })).toBe(false);
  });
});

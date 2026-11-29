import { describe, expect, it } from "vitest";
import {
  getPSGCChildren,
  getPSGCLocation,
  searchPSGCLocations,
} from "@/lib/psgc/client";

describe("locally bundled PSGC Q3 2026 directory", () => {
  it("uses the official Q3 barangay name correction for Lambagan", async () => {
    const results = await searchPSGCLocations("Lambagan");
    const lambagan = results.find((item) => item.code === "1001322005");

    expect(lambagan).toMatchObject({
      code: "1001322005",
      name: "Lambagan",
      level: "barangay",
      fullName: "Lambagan, Cabanglasan, Bukidnon, Region X (Northern Mindanao)",
    });

    const oldNameResults = await searchPSGCLocations("Lambangan");
    expect(oldNameResults.some((item) => item.code === "1001322005")).toBe(false);
  });

  it("returns a province with its complete regional path", async () => {
    const results = await searchPSGCLocations("Nueva Ecija");
    const province = results.find((item) => item.code === "0304900000");

    expect(province).toMatchObject({
      name: "Nueva Ecija",
      level: "province",
      fullName: "Nueva Ecija, Region III (Central Luzon)",
      ancestry: {
        region: { code: "0300000000" },
      },
    });
  });

  it("disambiguates a barangay by its municipality, province and region", async () => {
    const results = await searchPSGCLocations("Balangkare");
    const barangay = results.find((item) =>
      item.level === "barangay" && item.fullName.includes("General Mamerto Natividad"),
    );

    expect(barangay).toBeDefined();
    expect(barangay?.name).toBe("Balangkare Norte");
    expect(barangay?.fullName).toContain("Nueva Ecija");
    expect(barangay?.ancestry.cityMunicipality?.code).toBe("0304909000");
  });

  it("ranks the formal City of Manila for the common Manila query", async () => {
    const commonNameResults = await searchPSGCLocations("Manila");
    expect(commonNameResults[0]).toMatchObject({
      code: "1380600000",
      name: "City of Manila",
      level: "city",
    });

    const formalNameResults = await searchPSGCLocations("City of Manila");
    expect(formalNameResults[0]).toMatchObject({
      code: "1380600000",
      name: "City of Manila",
      level: "city",
    });
  });

  it("exposes all 14 Manila sub-municipalities before barangay drill-down", async () => {
    const manila = await getPSGCLocation("1380600000");
    const sections = await getPSGCChildren(manila);

    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe("Sub-municipalities");
    expect(sections[0].items).toHaveLength(14);
    expect(sections[0].items.map((item) => item.code)).toContain("1380601000");
  });

  it("limits a Manila sub-municipality to its own barangays", async () => {
    const tondo = await getPSGCLocation("1380601000");
    const sections = await getPSGCChildren(tondo);

    expect(tondo.fullName).toBe("Tondo I/II, City of Manila, National Capital Region (NCR)");
    expect(tondo.ancestry.cityMunicipality?.code).toBe("1380600000");
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe("Barangays");
    expect(sections[0].items.length).toBeGreaterThan(0);
    expect(sections[0].items.every((item) => item.code.startsWith("1380601"))).toBe(true);
  });

  it("keeps BARMM's Special Geographic Area separate from provinces", async () => {
    const specialArea = await getPSGCLocation("1999900000");
    const sections = await getPSGCChildren(specialArea);
    const municipality = await getPSGCLocation("1999901000");

    expect(specialArea.data.level).toBe("special-geographic-area");
    expect(specialArea.data.name).toBe("Special Geographic Area");
    expect(sections).toHaveLength(1);
    expect(sections[0].items).toHaveLength(8);
    expect(municipality.fullName).toBe(
      "Kapalawan, Special Geographic Area, Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)",
    );
    expect(municipality.ancestry.specialGeographicArea?.code).toBe("1999900000");
    expect(municipality.ancestry.province).toBeNull();
  });

  it("matches the PSA Q3 2026 publication totals", async () => {
    const directory = await import("@/data/psgc-directory-2026-q3.json");
    const data = directory.default;

    expect(data.meta.version).toBe("2026-Q3");
    expect(data.meta.counts).toMatchObject({
      regions: 18,
      provinces: 82,
      specialGeographicAreas: 1,
      cities: 149,
      municipalities: 1493,
      barangays: 42010,
      subMunicipalities: 14,
    });
    expect(data.regions).toHaveLength(18);
    expect(data.areas.filter((area) => area[3] === 0 && area[0] !== "1999900000")).toHaveLength(82);
    expect(data.areas.filter((area) => area[0] === "1999900000")).toHaveLength(1);
    expect(data.cities.filter((city) => city[3] === "City")).toHaveLength(149);
    expect(data.cities.filter((city) => city[3] === "Mun")).toHaveLength(1493);
    expect(data.cities.reduce((count, city) => count + (Array.isArray(city[4]) ? city[4].length : 0), 0)).toBe(42010);
    expect(data.subMunicipalities).toHaveLength(14);
  });
});

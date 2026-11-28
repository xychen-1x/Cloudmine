import { afterEach, describe, expect, it, vi } from "vitest";
import { getPSGCChildren } from "@/lib/psgc/client";
import type { PSGCLocationDetail } from "@/lib/psgc/types";

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

const regionAncestry = {
  region: { code: "1300000000", name: "National Capital Region" },
  province: null,
  cityMunicipality: { code: "1339000000", name: "City of Manila", type: "City" },
  subMunicipality: null,
};

describe("PSGC hierarchy navigation", () => {
  it("loads a Manila sub-municipality's barangays using both parent codes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      data: [
        { code: "1339000011", name: "Example Barangay" },
      ],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const location: PSGCLocationDetail = {
      data: {
        code: "1339000001",
        name: "Ermita",
        level: "sub-municipality",
      },
      ancestry: regionAncestry,
      fullName: "Ermita, City of Manila, National Capital Region",
    };

    const sections = await getPSGCChildren(location);
    const [requestUrl] = fetchMock.mock.calls[0] as [URL];

    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe("Barangays");
    expect(sections[0].items[0]).toMatchObject({
      name: "Example Barangay",
      level: "barangay",
    });
    expect(requestUrl.pathname).toBe("/api/v1/barangays");
    expect(requestUrl.searchParams.get("cityMunicipality")).toBe("1339000000");
    expect(requestUrl.searchParams.get("subMunicipality")).toBe("1339000001");
  });

  it("labels a province's city and municipality children by their source type", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      data: [
        { code: "0305403000", name: "Arayat", type: "Mun" },
        { code: "0305404000", name: "City Sample", type: "City", cityClass: "CC" },
      ],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const location: PSGCLocationDetail = {
      data: {
        code: "0305400000",
        name: "Pampanga",
        level: "province",
      },
      ancestry: {
        region: { code: "0300000000", name: "Region III" },
        province: null,
        cityMunicipality: null,
        subMunicipality: null,
      },
      fullName: "Pampanga, Region III",
    };

    const sections = await getPSGCChildren(location);

    expect(sections[0].items.map((item) => item.level)).toEqual([
      "municipality",
      "city",
    ]);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/locations/route";

const mocks = vi.hoisted(() => {
  class PSGCServiceErrorMock extends Error {
    status: number;
    constructor(message: string, status = 502) {
      super(message);
      this.status = status;
    }
  }
  return {
    searchMock: vi.fn(),
    PSGCServiceErrorMock,
  };
});

vi.mock("@/lib/psgc/client", () => ({
  searchPSGCLocations: mocks.searchMock,
  PSGCServiceError: mocks.PSGCServiceErrorMock,
}));

afterEach(() => {
  vi.clearAllMocks();
});

const sampleResult = {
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
};

describe("GET /api/locations", () => {
  it("rejects short, overlong, and unsafe queries before searching", async () => {
    const short = await GET(new Request("https://cloudmine.test/api/locations?q=M"));
    const unsafe = await GET(new Request("https://cloudmine.test/api/locations?q=Manila%3Cscript%3E"));
    const long = await GET(new Request(
      "https://cloudmine.test/api/locations?q=" + "M".repeat(81),
    ));

    expect(short.status).toBe(400);
    expect(unsafe.status).toBe(400);
    expect(long.status).toBe(400);
    expect(mocks.searchMock).not.toHaveBeenCalled();
  });

  it("returns PSGC search results in a private no-store response", async () => {
    mocks.searchMock.mockResolvedValue([sampleResult]);

    const response = await GET(new Request("https://cloudmine.test/api/locations?q=Batasan"));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(payload.locations).toEqual([sampleResult]);
    expect(mocks.searchMock).toHaveBeenCalledWith("Batasan");
  });

  it("returns an empty array for a valid query without matching places", async () => {
    mocks.searchMock.mockResolvedValue([]);

    const response = await GET(new Request("https://cloudmine.test/api/locations?q=NoSuchPlace"));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.locations).toEqual([]);
  });

  it("maps rate limits and upstream errors to safe responses", async () => {
    mocks.searchMock.mockRejectedValueOnce(
      new mocks.PSGCServiceErrorMock("rate limited", 429),
    );
    const limited = await GET(new Request("https://cloudmine.test/api/locations?q=Manila"));
    expect(limited.status).toBe(429);

    mocks.searchMock.mockRejectedValueOnce(
      new mocks.PSGCServiceErrorMock("unavailable", 502),
    );
    const unavailable = await GET(new Request("https://cloudmine.test/api/locations?q=Manila"));
    expect(unavailable.status).toBe(502);
  });
});

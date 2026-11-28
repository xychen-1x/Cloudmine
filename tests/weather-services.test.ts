import { afterEach, describe, expect, it, vi } from "vitest";
import { searchPhilippineLocations } from "@/lib/weather/geocoding";
import {
  FORECAST_VARIABLE_COUNT,
  FORECAST_REVALIDATE_SECONDS,
  getForecastRequestIdentity,
  getPhilippineForecast,
} from "@/lib/weather/forecast";
import type { ResolvedLocation } from "@/lib/weather/types";

const location: ResolvedLocation = {
  id: 1701668,
  name: "Manila",
  admin1: "Metro Manila",
  country: "Philippines",
  countryCode: "PH",
  latitude: 14.5995,
  longitude: 120.9842,
  timezone: "Asia/Manila",
};

function openMeteoForecast() {
  const currentTime = Math.floor(Date.now() / 3_600_000) * 3_600;
  const utcOffsetSeconds = 28_800;
  const hourlyTimes = Array.from({ length: 48 }, (_, index) => currentTime + index * 3_600);
  const currentDate = new Date((currentTime + utcOffsetSeconds) * 1_000);
  const year = currentDate.getUTCFullYear();
  const month = currentDate.getUTCMonth();
  const day = currentDate.getUTCDate();
  const dailyTimes = Array.from({ length: 7 }, (_, index) =>
    Date.UTC(year, month, day + index - 1, 16) / 1_000
  );
  return {
    timezone: "Asia/Manila",
    utc_offset_seconds: utcOffsetSeconds,
    current: {
      time: currentTime,
      is_day: 1,
      temperature_2m: 30,
      apparent_temperature: 34,
      relative_humidity_2m: 75,
      weather_code: 2,
    },
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTimes.map(() => 29),
      precipitation_probability: hourlyTimes.map(() => 25),
      precipitation: hourlyTimes.map(() => 0),
      weather_code: hourlyTimes.map(() => 2),
      is_day: hourlyTimes.map(() => 1),
    },
    daily: {
      time: dailyTimes,
      temperature_2m_max: [32, 32, 31, 30, 31, 32, 32],
      temperature_2m_min: [25, 25, 24, 24, 25, 25, 25],
      precipitation_probability_max: [20, 35, 60, 70, 25, 15, 10],
      weather_code: [2, 3, 61, 63, 2, 1, 0],
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Open-Meteo request construction", () => {
  it("builds a canonical forecast identity from request inputs, not display identity", () => {
    const renamed = {
      ...location,
      id: 1717512,
      name: "Quezon City",
      admin1: "Metro Manila",
    };
    expect(getForecastRequestIdentity(renamed)).toBe(getForecastRequestIdentity(location));

    const otherTimezone = {
      ...location,
      timezone: "Asia/Singapore",
    };
    expect(getForecastRequestIdentity(otherTimezone)).not.toBe(getForecastRequestIdentity(location));

    const otherCoordinates = {
      ...location,
      latitude: 14.6,
    };
    expect(getForecastRequestIdentity(otherCoordinates)).not.toBe(getForecastRequestIdentity(location));

    const identity = new URL(getForecastRequestIdentity(location));
    expect([...identity.searchParams.keys()]).toEqual([...identity.searchParams.keys()].sort());
    expect(identity.searchParams.get("timeformat")).toBe("unixtime");
    expect(identity.searchParams.get("forecast_days")).toBe("7");
    expect(FORECAST_VARIABLE_COUNT).toBe(14);
  });

  it("sends a Philippine-only geocoding request with a 24-hour data-cache TTL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      results: [{
        id: 1701668,
        name: "Manila",
        latitude: 14.5995,
        longitude: 120.9842,
        country: "Philippines",
        country_code: "PH",
        admin1: "Metro Manila",
        timezone: "Asia/Manila",
      }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchPhilippineLocations(" Manila ");
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [requestUrl, options] = fetchMock.mock.calls[0] as [URL, RequestInit & { next?: { revalidate?: number } }];
    expect(requestUrl.searchParams.get("name")).toBe("Manila");
    expect(requestUrl.searchParams.get("countryCode")).toBe("PH");
    expect(requestUrl.searchParams.get("count")).toBe("8");
    expect(options.next?.revalidate).toBe(86_400);
  });

  it("requests the approved 14 variables and caches a forecast for 600 seconds", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(openMeteoForecast()), {
      status: 200,
      headers: {
        "content-type": "application/json",
        date: "Tue, 24 Nov 2026 12:00:00 GMT",
      },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getPhilippineForecast({ ...location, id: 1701669 });
    expect(result.ok).toBe(true);
    expect(result.ok && result.value.sourceResponseTime).toBe("2026-11-24T12:00:00.000Z");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [requestUrl, options] = fetchMock.mock.calls[0] as [URL, RequestInit & { next?: { revalidate?: number } }];
    const current = requestUrl.searchParams.get("current")?.split(",") ?? [];
    const hourly = requestUrl.searchParams.get("hourly")?.split(",") ?? [];
    const daily = requestUrl.searchParams.get("daily")?.split(",") ?? [];
    expect(current).toHaveLength(5);
    expect(hourly).toHaveLength(5);
    expect(daily).toHaveLength(4);
    expect(current.length + hourly.length + daily.length).toBe(14);
    expect(current).toContain("is_day");
    expect(hourly).toContain("is_day");
    expect(requestUrl.searchParams.get("forecast_days")).toBe("7");
    expect(requestUrl.searchParams.get("timezone")).toBe("Asia/Manila");
    expect(requestUrl.searchParams.get("timeformat")).toBe("unixtime");
    expect(requestUrl.searchParams.get("temperature_unit")).toBe("celsius");
    expect(requestUrl.searchParams.get("precipitation_unit")).toBe("mm");
    expect(options.next?.revalidate).toBe(FORECAST_REVALIDATE_SECONDS);
    expect(FORECAST_VARIABLE_COUNT).toBe(14);
  });

  it("rejects an invalid HTTP Date header as an unverifiable timestamp", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(openMeteoForecast()), {
      status: 200,
      headers: {
        "content-type": "application/json",
        date: "not-a-valid-http-date",
      },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getPhilippineForecast({ ...location, id: 1701672 });
    expect(result.ok).toBe(true);
    expect(result.ok && result.value.sourceResponseTime).toBeNull();
  });

  it("does not invent a response timestamp when the HTTP Date header is absent", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(openMeteoForecast()), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getPhilippineForecast({ ...location, id: 1701671 });
    expect(result.ok).toBe(true);
    expect(result.ok && result.value.sourceResponseTime).toBeNull();
  });

  it("backs off for 60 seconds on the first 429 and 300 seconds after a repeated 429", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T12:00:00.000Z"));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);

    const first = await getPhilippineForecast({ ...location, id: 1701670 });
    expect(first.ok).toBe(false);
    if (first.ok) throw new Error("Expected first rate limit.");
    expect(first.error.retryAfterSeconds).toBe(60);

    const secondWhileCoolingDown = await getPhilippineForecast({ ...location, id: 1701670 });
    expect(secondWhileCoolingDown.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_001);
    const repeated = await getPhilippineForecast({ ...location, id: 1701670 });
    expect(repeated.ok).toBe(false);
    if (repeated.ok) throw new Error("Expected repeated rate limit.");
    expect(repeated.error.retryAfterSeconds).toBe(300);

    const third = await getPhilippineForecast({ ...location, id: 1701670 });
    expect(third.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

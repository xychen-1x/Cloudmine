import { describe, expect, it } from "vitest";
import {
  parseForecastResponse,
  parseLocationByIdResponse,
  parseLocationSearchResponse,
} from "@/lib/weather/validation";
import { getResponseAgeState, getResponseAgeMinutes } from "@/lib/weather/freshness";
import { describeWeatherCode } from "@/lib/weather/weather-codes";

function location(id: number, countryCode = "PH") {
  return {
    id,
    name: "Manila",
    latitude: 14.5995,
    longitude: 120.9842,
    country: countryCode === "PH" ? "Philippines" : "Other",
    country_code: countryCode,
    admin1: "Metro Manila",
    timezone: "Asia/Manila",
  };
}

function forecastPayload() {
  const currentTime = Date.UTC(2026, 10, 24, 0) / 1_000;
  const hourlyTimes = Array.from({ length: 48 }, (_, index) => currentTime + index * 3_600);
  const dailyTimes = Array.from({ length: 7 }, (_, index) =>
    Date.UTC(2026, 10, 23 + index, 16) / 1_000
  );

  return {
    timezone: "Asia/Manila",
    utc_offset_seconds: 28_800,
    current: {
      time: currentTime,
      is_day: 1,
      temperature_2m: 30.2,
      apparent_temperature: 35.1,
      relative_humidity_2m: 72,
      weather_code: 2,
    },
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTimes.map((_, index) => 29 - index / 10),
      precipitation_probability: hourlyTimes.map(() => 25),
      precipitation: hourlyTimes.map(() => 0),
      weather_code: hourlyTimes.map(() => 2),
      is_day: hourlyTimes.map((_, index) => {
        const localHour = (8 + index) % 24;
        return localHour >= 6 && localHour < 18 ? 1 : 0;
      }),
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

describe("Open-Meteo payload validation", () => {
  it("keeps only valid Philippine locations and caps the result at eight", () => {
    const results = Array.from({ length: 10 }, (_, index) => location(index + 1));
    results.push(location(99, "US"));
    const parsed = parseLocationSearchResponse({ results });

    expect(parsed).toHaveLength(8);
    expect(parsed?.every((item) => item.countryCode === "PH")).toBe(true);
    expect(parsed?.[0]).toMatchObject({
      id: 1,
      name: "Manila",
      admin1: "Metro Manila",
      timezone: "Asia/Manila",
    });
  });

  it("rejects malformed location records and non-Philippine ID lookups", () => {
    expect(parseLocationSearchResponse({ results: [{ id: "not-a-number" }] })).toEqual([]);
    expect(parseLocationSearchResponse({ error: true })).toBeNull();
    expect(parseLocationSearchResponse({ results: [location(0), location(-1)] })).toEqual([]);
    expect(parseLocationSearchResponse({ results: [{ ...location(4), country_code: "USA" }] })).toEqual([]);
    expect(parseLocationByIdResponse(location(7, "US"), 7)).toBeNull();
    expect(parseLocationByIdResponse(location(8), 7)).toBeNull();
    expect(parseLocationByIdResponse(location(0), 0)).toBeNull();
  });

  it("supports a future country-neutral identity contract without enabling worldwide search", () => {
    const newYork = {
      ...location(99, "US"),
      timezone: "America/New_York",
    };
    const parsed = parseLocationSearchResponse({ results: [newYork] }, null);
    expect(parsed?.[0]).toMatchObject({
      id: 99,
      countryCode: "US",
      timezone: "America/New_York",
    });

    const missingForeignTimezone = {
      ...newYork,
      timezone: "Invalid/Timezone",
    };
    expect(parseLocationSearchResponse({ results: [missingForeignTimezone] }, null)).toEqual([]);
    // The production parser default remains PH-only.
    expect(parseLocationSearchResponse({ results: [newYork] })).toEqual([]);
  });

  it("maps exactly 24 future hourly points and seven daily points", () => {
    const parsed = parseForecastResponse(forecastPayload(), "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000);

    expect(parsed).not.toBeNull();
    expect(parsed?.current.temperatureC).toBe(30.2);
    expect(parsed?.current.apparentTemperatureC).toBe(35.1);
    expect(parsed?.hourly).toHaveLength(24);
    expect(parsed?.hourly[0].time).toBe(Date.UTC(2026, 10, 24, 0) / 1_000);
    expect(parsed?.current.isDay).toBe(true);
    expect(parsed?.hourly[0].isDay).toBe(true);
    expect(parsed?.daily).toHaveLength(7);
    expect(parsed?.daily[0].date).toBe("2026-11-24");
    expect(parsed?.daily[0].maxTemperatureC).toBe(32);
  });

  it("rejects a provider timezone that disagrees with the canonical location timezone", () => {
    const mismatch = forecastPayload();
    mismatch.timezone = "America/New_York";
    expect(parseForecastResponse(mismatch, "Asia/Manila", mismatch.current.time)).toBeNull();
  });

  it("rejects misaligned arrays, invalid probabilities and reversed daily ranges", () => {
    const misaligned = forecastPayload();
    misaligned.hourly.temperature_2m.pop();
    expect(parseForecastResponse(misaligned, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();

    const invalidProbability = forecastPayload();
    invalidProbability.daily.precipitation_probability_max[0] = 120;
    expect(parseForecastResponse(invalidProbability, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();

    const reversedRange = forecastPayload();
    reversedRange.daily.temperature_2m_min[0] = 35;
    expect(parseForecastResponse(reversedRange, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();

    const invalidCalendarDate = forecastPayload();
    invalidCalendarDate.daily.time[0] = -1;
    expect(parseForecastResponse(invalidCalendarDate, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();

    const unorderedHours = forecastPayload();
    [unorderedHours.hourly.time[0], unorderedHours.hourly.time[1]] =
      [unorderedHours.hourly.time[1], unorderedHours.hourly.time[0]];
    expect(parseForecastResponse(unorderedHours, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();
  });

  it("converts daily UTC boundaries with positive and negative location offsets", () => {
    const positive = forecastPayload();
    expect(parseForecastResponse(positive, "Asia/Manila", positive.current.time)?.daily[0].date)
      .toBe("2026-11-24");

    const negative = forecastPayload();
    negative.timezone = "Pacific/Honolulu";
    negative.utc_offset_seconds = -36_000;
    negative.daily.time = Array.from({ length: 7 }, (_, index) =>
      Date.UTC(2026, 10, 24 + index, 10) / 1_000
    );
    expect(parseForecastResponse(negative, "Pacific/Honolulu", negative.current.time)?.daily[0].date)
      .toBe("2026-11-24");
  });

  it("keeps daily calendar labels stable across a DST boundary", () => {
    const payload = forecastPayload();
    const now = Date.UTC(2026, 2, 28, 12) / 1_000;
    payload.timezone = "Europe/Berlin";
    payload.utc_offset_seconds = 3_600;
    payload.current.time = now;
    payload.hourly.time = Array.from({ length: 48 }, (_, index) => now + index * 3_600);
    payload.daily.time = Array.from({ length: 7 }, (_, index) =>
      Date.UTC(2026, 2, 27 + index, 23) / 1_000
    );

    const parsed = parseForecastResponse(payload, "Europe/Berlin", now);
    expect(parsed?.daily.map((day) => day.date)).toEqual([
      "2026-03-28",
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
      "2026-04-01",
      "2026-04-02",
      "2026-04-03",
    ]);
  });

  it("rejects implausible current valid-time and invalid day/night flags", () => {
    const tooOld = forecastPayload();
    tooOld.current.time -= 25 * 60 * 60;
    expect(parseForecastResponse(tooOld, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();

    const invalidFlag = forecastPayload();
    invalidFlag.hourly.is_day[0] = 2 as 0 | 1;
    expect(parseForecastResponse(invalidFlag, "Asia/Manila", Date.UTC(2026, 10, 24, 0) / 1_000)).toBeNull();
  });
});

describe("source freshness and weather codes", () => {
  it("calculates age from the HTTP response timestamp, independently of weather valid time", () => {
    const now = Date.UTC(2026, 10, 24, 13, 0);
    expect(getResponseAgeMinutes("2026-11-24T12:00:00.000Z", now)).toBe(60);
  });

  it("applies the approved 60/90-minute response-age thresholds", () => {
    expect(getResponseAgeState(60)).toBe("fresh");
    expect(getResponseAgeState(61)).toBe("stale");
    expect(getResponseAgeState(90)).toBe("stale");
    expect(getResponseAgeState(91)).toBe("expired");
    expect(getResponseAgeState(null)).toBe("unknown");
  });

  it("does not label a missing, invalid, or far-future response timestamp as recent", () => {
    const now = Date.UTC(2026, 10, 24, 13, 0);
    expect(getResponseAgeMinutes(null, now)).toBeNull();
    expect(getResponseAgeMinutes("not-a-time", now)).toBeNull();
    expect(getResponseAgeMinutes("2026-11-25T08:00:00.000Z", now)).toBeNull();
  });

  it("maps documented WMO weather codes and safely handles unknown values", () => {
    expect(describeWeatherCode(95).label).toBe("Thunderstorm");
    expect(describeWeatherCode(0).label).toBe("Clear sky");
    expect(describeWeatherCode(88).label).toBe("Variable conditions");
    expect(describeWeatherCode(null).label).toBe("Conditions unavailable");
  });
});

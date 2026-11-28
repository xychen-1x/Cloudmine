import type {
  CurrentWeather,
  DailyWeather,
  HourlyWeather,
  ResolvedLocation,
  WeatherForecastData,
} from "./types";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value);
}

function isWeatherCode(value: unknown): value is number | null {
  return value === null || (
    Number.isInteger(value) && typeof value === "number" && value >= 0 && value <= 99
  );
}

function isUnixTimestamp(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === "number" && value >= 0;
}

function isDayFlag(value: unknown): value is number | null {
  return value === null || value === 0 || value === 1;
}

function isStrictlyIncreasing(values: number[]): boolean {
  return values.every((value, index) => index === 0 || values[index - 1] < value);
}

function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length < 3 || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function parseLocation(value: unknown): ResolvedLocation | null {
  if (!isObject(value)) return null;

  const id = value.id;
  const name = value.name;
  const country = value.country;
  const countryCode = value.country_code;
  const latitude = value.latitude;
  const longitude = value.longitude;
  const admin1 = value.admin1;
  const timezone = value.timezone;

  if (
    !Number.isSafeInteger(id) ||
    typeof name !== "string" ||
    name.trim().length === 0 ||
    typeof country !== "string" ||
    country.trim().length === 0 ||
    countryCode !== "PH" ||
    !isFiniteNumber(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !isFiniteNumber(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  const resolvedTimezone = isTimeZone(timezone) ? timezone : "Asia/Manila";
  return {
    id: id as number,
    name: name.trim(),
    admin1: typeof admin1 === "string" && admin1.trim() ? admin1.trim() : null,
    country: country.trim(),
    countryCode: "PH",
    latitude,
    longitude,
    timezone: resolvedTimezone,
  };
}

export function parseLocationSearchResponse(payload: unknown): ResolvedLocation[] | null {
  if (!isObject(payload) || !Array.isArray(payload.results)) return null;

  const unique = new Map<number, ResolvedLocation>();
  for (const item of payload.results) {
    const location = parseLocation(item);
    if (location) unique.set(location.id, location);
    if (unique.size >= 8) break;
  }

  return [...unique.values()];
}

export function parseLocationByIdResponse(
  payload: unknown,
  requestedId: number,
): ResolvedLocation | null {
  const candidate = isObject(payload) && Array.isArray(payload.results)
    ? payload.results[0]
    : payload;
  const location = parseLocation(candidate);
  return location?.id === requestedId ? location : null;
}

function readNumberArray(
  source: JsonObject,
  key: string,
  expectedLength: number,
): Array<number | null> | null {
  const value = source[key];
  if (!Array.isArray(value) || value.length !== expectedLength) return null;
  if (!value.every(isNullableNumber)) return null;
  return value as Array<number | null>;
}

function readCodeArray(
  source: JsonObject,
  key: string,
  expectedLength: number,
): Array<number | null> | null {
  const value = source[key];
  if (!Array.isArray(value) || value.length !== expectedLength) return null;
  if (!value.every(isWeatherCode)) return null;
  return value as Array<number | null>;
}

function readDayArray(
  source: JsonObject,
  key: string,
  expectedLength: number,
): Array<number | null> | null {
  const value = source[key];
  if (!Array.isArray(value) || value.length !== expectedLength) return null;
  if (!value.every(isDayFlag)) return null;
  return value as Array<number | null>;
}

function readCurrent(source: unknown): CurrentWeather | null {
  if (!isObject(source)) return null;
  if (
    !isUnixTimestamp(source.time) ||
    !isDayFlag(source.is_day) ||
    !isNullableNumber(source.temperature_2m) ||
    !isNullableNumber(source.apparent_temperature) ||
    !isNullableNumber(source.relative_humidity_2m) ||
    !isWeatherCode(source.weather_code) ||
    (typeof source.relative_humidity_2m === "number" &&
      (source.relative_humidity_2m < 0 || source.relative_humidity_2m > 100))
  ) {
    return null;
  }

  return {
    time: source.time,
    isDay: source.is_day === null ? null : source.is_day === 1,
    temperatureC: source.temperature_2m,
    apparentTemperatureC: source.apparent_temperature,
    relativeHumidityPercent: source.relative_humidity_2m,
    weatherCode: source.weather_code,
  };
}

function toLocationDate(timestamp: number, utcOffsetSeconds: number): string {
  const localBoundary = new Date((timestamp + utcOffsetSeconds) * 1_000);
  const year = localBoundary.getUTCFullYear();
  const month = String(localBoundary.getUTCMonth() + 1).padStart(2, "0");
  const day = String(localBoundary.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseForecastResponse(
  payload: unknown,
  fallbackTimezone: string,
  nowEpochSeconds = Math.floor(Date.now() / 1_000),
): WeatherForecastData | null {
  if (
    !isObject(payload) ||
    !isObject(payload.hourly) ||
    !isObject(payload.daily) ||
    !isTimeZone(payload.timezone) ||
    !isTimeZone(fallbackTimezone) ||
    !Number.isInteger(payload.utc_offset_seconds) ||
    typeof payload.utc_offset_seconds !== "number" ||
    payload.utc_offset_seconds < -50_400 ||
    payload.utc_offset_seconds > 50_400
  ) {
    return null;
  }

  const utcOffsetSeconds = payload.utc_offset_seconds;
  const current = readCurrent(payload.current);
  if (!current) return null;

  // This is a plausibility guard for the provider's valid-time field, not the
  // HTTP response-age policy. It deliberately does not reuse the 90-minute rule.
  if (
    current.time < nowEpochSeconds - 24 * 60 * 60 ||
    current.time > nowEpochSeconds + 3 * 60 * 60
  ) return null;

  const hourlySource = payload.hourly;
  const hourlyTimes = hourlySource.time;
  if (
    !Array.isArray(hourlyTimes) ||
    hourlyTimes.length < 24 ||
    !hourlyTimes.every(isUnixTimestamp) ||
    !isStrictlyIncreasing(hourlyTimes)
  ) {
    return null;
  }

  const hourlyTemperatures = readNumberArray(hourlySource, "temperature_2m", hourlyTimes.length);
  const hourlyProbabilities = readNumberArray(hourlySource, "precipitation_probability", hourlyTimes.length);
  const hourlyPrecipitation = readNumberArray(hourlySource, "precipitation", hourlyTimes.length);
  const hourlyCodes = readCodeArray(hourlySource, "weather_code", hourlyTimes.length);
  const hourlyIsDay = readDayArray(hourlySource, "is_day", hourlyTimes.length);

  if (
    !hourlyTemperatures ||
    !hourlyProbabilities ||
    !hourlyPrecipitation ||
    !hourlyCodes ||
    !hourlyIsDay
  ) return null;

  if (hourlyProbabilities.some((value) => value !== null && (value < 0 || value > 100))) {
    return null;
  }
  if (hourlyPrecipitation.some((value) => value !== null && value < 0)) return null;

  const firstFutureHour = hourlyTimes.findIndex((time) => time >= current.time);
  if (firstFutureHour < 0 || hourlyTimes.length - firstFutureHour < 24) return null;

  const hourly: HourlyWeather[] = hourlyTimes
    .slice(firstFutureHour, firstFutureHour + 24)
    .map((time, index) => {
      const position = firstFutureHour + index;
      return {
        time,
        isDay: hourlyIsDay[position] === null ? null : hourlyIsDay[position] === 1,
        temperatureC: hourlyTemperatures[position],
        precipitationProbabilityPercent: hourlyProbabilities[position],
        precipitationMm: hourlyPrecipitation[position],
        weatherCode: hourlyCodes[position],
      };
    });

  const dailySource = payload.daily;
  const dailyTimes = dailySource.time;
  if (
    !Array.isArray(dailyTimes) ||
    dailyTimes.length < 7 ||
    !dailyTimes.every(isUnixTimestamp) ||
    !isStrictlyIncreasing(dailyTimes)
  ) return null;

  const dailyMax = readNumberArray(dailySource, "temperature_2m_max", dailyTimes.length);
  const dailyMin = readNumberArray(dailySource, "temperature_2m_min", dailyTimes.length);
  const dailyProbability = readNumberArray(dailySource, "precipitation_probability_max", dailyTimes.length);
  const dailyCodes = readCodeArray(dailySource, "weather_code", dailyTimes.length);

  if (!dailyMax || !dailyMin || !dailyProbability || !dailyCodes) return null;
  if (dailyProbability.some((value) => value !== null && (value < 0 || value > 100))) return null;

  const daily: DailyWeather[] = dailyTimes.slice(0, 7).map((timestamp, index) => ({
    date: toLocationDate(timestamp, utcOffsetSeconds),
    minTemperatureC: dailyMin[index],
    maxTemperatureC: dailyMax[index],
    weatherCode: dailyCodes[index],
    precipitationProbabilityPercent: dailyProbability[index],
  }));

  if (new Set(daily.map((day) => day.date)).size !== daily.length) return null;

  for (const day of daily) {
    if (
      day.minTemperatureC !== null &&
      day.maxTemperatureC !== null &&
      day.minTemperatureC > day.maxTemperatureC
    ) return null;
  }

  return {
    // The GeoNames-resolved IANA timezone is the canonical location timezone.
    timezone: fallbackTimezone,
    current,
    hourly,
    daily,
  };
}

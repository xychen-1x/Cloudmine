export type WeatherErrorCode =
  | "not_found"
  | "rate_limited"
  | "upstream_unavailable"
  | "invalid_response"
  | "timeout"
  | "stale_data";

export type WeatherError = {
  code: WeatherErrorCode;
  message: string;
  retryAfterSeconds?: number;
};

export type WeatherResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: WeatherError };

/**
 * Canonical provider identity for an Open-Meteo/GeoNames location.
 * The numeric ID is the stable provider ID; names are presentation fields.
 * countryCode is ISO 3166-1 alpha-2 and timezone is an IANA time-zone ID.
 */
export type LocationIdentity = {
  id: number;
  countryCode: string;
  timezone: string;
};

export type LocationSearchItem = LocationIdentity & {
  name: string;
  admin1: string | null;
  country: string;
};

export type ResolvedLocation = LocationSearchItem & {
  latitude: number;
  longitude: number;
};

export type CurrentWeather = {
  time: number;
  isDay: boolean | null;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPercent: number | null;
  weatherCode: number | null;
};

export type HourlyWeather = {
  time: number;
  isDay: boolean | null;
  temperatureC: number | null;
  precipitationProbabilityPercent: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
};

export type DailyWeather = {
  date: string;
  minTemperatureC: number | null;
  maxTemperatureC: number | null;
  weatherCode: number | null;
  precipitationProbabilityPercent: number | null;
};

export type WeatherForecastData = {
  timezone: string;
  current: CurrentWeather;
  hourly: HourlyWeather[];
  daily: DailyWeather[];
};

export type WeatherForecast = WeatherForecastData & {
  // Origination time of the Open-Meteo HTTP response, not the model run time.
  sourceResponseTime: string | null;
};

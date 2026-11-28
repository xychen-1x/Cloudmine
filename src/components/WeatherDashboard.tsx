"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getResponseAgeState, getResponseAgeMinutes } from "@/lib/weather/freshness";
import { describeWeatherCode } from "@/lib/weather/weather-codes";
import type {
  DailyWeather,
  HourlyWeather,
  LocationSearchItem,
  WeatherForecast,
} from "@/lib/weather/types";

type Props = {
  location: LocationSearchItem;
  forecast: WeatherForecast | null;
  initialAgeMinutes: number | null;
  errorMessage?: string;
};

function formatTemperature(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}°`;
}

function formatTime(value: number, timezone: string): string {
  if (!Number.isSafeInteger(value) || value <= 0) return "—";
  try {
    return new Intl.DateTimeFormat("en-PH", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(value * 1_000));
  } catch {
    return "—";
  }
}

function formatDay(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  return new Intl.DateTimeFormat("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function precipitationLabel(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}%`;
}

function responseAgeCopy(state: ReturnType<typeof getResponseAgeState>, age: number | null): string {
  if (state === "fresh") return age === null ? "Response time unavailable" : `Open-Meteo response received ${age} min ago`;
  if (state === "stale") return age === null ? "Response time unavailable" : `Open-Meteo response is aging · ${age} min old`;
  if (state === "expired") return "Open-Meteo response is older than 90 minutes";
  return "Open-Meteo response timestamp could not be verified";
}

function HourCard({ item, timezone }: { item: HourlyWeather; timezone: string }) {
  const weather = describeWeatherCode(item.weatherCode);
  return (
    <article className="hour-card">
      <p className="hour-time">{formatTime(item.time, timezone)}</p>
      <span className="hour-icon" aria-hidden="true">{weather.icon}</span>
      <p className="hour-temp">{formatTemperature(item.temperatureC)}</p>
      <p className="hour-rain">☔ {precipitationLabel(item.precipitationProbabilityPercent)} chance</p>
      <p className="hour-precipitation">
        {item.precipitationMm === null ? "— mm" : `${item.precipitationMm.toFixed(1)} mm`}
      </p>
    </article>
  );
}

function DayRow({ item }: { item: DailyWeather }) {
  const weather = describeWeatherCode(item.weatherCode);
  return (
    <div className="day-row">
      <span className="day-name">{formatDay(item.date)}</span>
      <span className="day-weather">
        <span aria-hidden="true">{weather.icon}</span>
        <span>{weather.label}</span>
      </span>
      <span className="day-rain">☔ {precipitationLabel(item.precipitationProbabilityPercent)}</span>
      <span className="day-temperatures">
        <strong>{formatTemperature(item.maxTemperatureC)}</strong>
        <span>{formatTemperature(item.minTemperatureC)}</span>
      </span>
    </div>
  );
}

export function WeatherDashboard({
  location,
  forecast,
  initialAgeMinutes,
  errorMessage,
}: Props) {
  const [ageMinutes, setAgeMinutes] = useState<number | null>(initialAgeMinutes);

  useEffect(() => {
    if (!forecast) return;
    const updateAge = () => {
      setAgeMinutes(getResponseAgeMinutes(forecast.sourceResponseTime));
    };
    updateAge();
    const timer = window.setInterval(updateAge, 60_000);
    return () => window.clearInterval(timer);
  }, [forecast]);

  const responseAgeState = getResponseAgeState(ageMinutes);
  const currentCanBePresented = responseAgeState === "fresh" || responseAgeState === "stale";
  const forecastCanBePresented = ageMinutes !== null && ageMinutes <= 360;
  const timezone = forecast?.timezone ?? location.timezone;
  const currentDescription = forecast
    ? describeWeatherCode(forecast.current.weatherCode)
    : null;

  return (
    <main className="weather-page">
      <div className="weather-page-top" style={{ justifyContent: "flex-end" }}>
        <Link href="/" className="region-pill">PHILIPPINES</Link>
      </div>
      <section className="location-heading">
        <p className="eyebrow">LOCAL WEATHER</p>
        <h1>{location.name}</h1>
        <p className="location-subtitle">
          {[location.admin1, location.country].filter(Boolean).join(", ")}
          <span className="location-dot">·</span>
          {forecast?.timezone ?? location.timezone}
        </p>
      </section>

      {!forecast ? (
        <section className="notice-card notice-error" role="alert">
          <h2>Weather data is temporarily unavailable</h2>
          <p>{errorMessage ?? "Please try again in a little while."}</p>
          <p>Your location selection is saved in this page address. You can retry by refreshing.</p>
        </section>
      ) : (
        <>
          <section className={`freshness-banner freshness-${responseAgeState}`} aria-live="polite">
            <span className="freshness-dot" aria-hidden="true" />
            <span>{responseAgeCopy(responseAgeState, ageMinutes)}</span>
            <span className="freshness-time">Valid time: {formatTime(forecast.current.time, timezone)}</span>
          </section>

          {!currentCanBePresented ? (
            <section className="notice-card notice-warning" role="status">
              <h2>Current conditions are no longer shown</h2>
              <p>
                The last Open-Meteo API response is more than 90 minutes old, or its response
                timestamp could not be verified. We hide current conditions as a precaution.
              </p>
            </section>
          ) : (
            <section className="current-card" aria-label="Current weather conditions">
              <div className="current-overview">
                <div>
                  <p className="card-kicker">CURRENT CONDITIONS</p>
                  <p className="current-temperature">{formatTemperature(forecast.current.temperatureC)}</p>
                  <p className="current-description">{currentDescription?.label}</p>
                </div>
                <span className="current-icon" aria-hidden="true">{currentDescription?.icon}</span>
              </div>
              <div className="current-details">
                <div className="detail-tile">
                  <span className="detail-symbol" aria-hidden="true">🌡️</span>
                  <span className="detail-label">Feels like</span>
                  <strong>{formatTemperature(forecast.current.apparentTemperatureC)}</strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-symbol" aria-hidden="true">💧</span>
                  <span className="detail-label">Humidity</span>
                  <strong>
                    {forecast.current.relativeHumidityPercent === null
                      ? "—"
                      : `${Math.round(forecast.current.relativeHumidityPercent)}%`}
                  </strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-symbol" aria-hidden="true">🕒</span>
                  <span className="detail-label">Valid time</span>
                  <strong>{formatTime(forecast.current.time, timezone)}</strong>
                </div>
              </div>
            </section>
          )}

          {forecastCanBePresented ? (
            <>
              <section className="forecast-section" aria-labelledby="hourly-title">
                <div className="section-heading">
                  <div>
                    <p className="card-kicker">PLAN YOUR DAY</p>
                    <h2 id="hourly-title">Next 24 hours</h2>
                  </div>
                  <span className="section-unit">°C · Rain chance</span>
                </div>
                <div className="hourly-strip">
                  {forecast.hourly.map((item) => <HourCard key={item.time} item={item} timezone={timezone} />)}
                </div>
              </section>

              <section className="forecast-section daily-section" aria-labelledby="daily-title">
                <div className="section-heading">
                  <div>
                    <p className="card-kicker">THE WEEK AHEAD</p>
                    <h2 id="daily-title">7-day forecast</h2>
                  </div>
                  <span className="section-unit">High / Low</span>
                </div>
                <div className="daily-list">
                  {forecast.daily.map((item) => <DayRow key={item.date} item={item} />)}
                </div>
              </section>
            </>
          ) : (
            <section className="notice-card notice-warning" role="status">
              <h2>Forecast temporarily hidden</h2>
              <p>
                The last Open-Meteo API response is more than six hours old, or its response
                timestamp could not be verified. We hide forecast values as a precaution.
              </p>
            </section>
          )}
        </>
      )}

      <footer className="weather-footer">
        <p>
          Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
          {" "}· Location data based on <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>
        </p>
        <p>Weathercast is non-commercial and ad-free. Model run age is not exposed by the Open-Meteo Best Match response; this response-age indicator is not a model-age measurement. Model data is not an official PAGASA warning.</p>
      </footer>
    </main>
  );
}

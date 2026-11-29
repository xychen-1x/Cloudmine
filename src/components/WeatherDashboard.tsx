"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LocalTimeClock } from "@/components/LocalTimeClock";
import { getResponseAgeMinutes, getResponseAgeState } from "@/lib/weather/freshness";
import { describeWeatherCode } from "@/lib/weather/weather-codes";
import { formatUnixTimeInTimeZone } from "@/lib/weather/time";
import type {
  DailyWeather,
  HourlyWeather,
  LocationSearchItem,
  WeatherForecast,
} from "@/lib/weather/types";
import styles from "./WeatherDashboard.module.css";

type Props = {
  location: LocationSearchItem;
  forecast: WeatherForecast | null;
  initialAgeMinutes: number | null;
  errorMessage?: string;
};

type WeatherKind = "clear" | "partly" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm" | "unknown";

function formatTemperature(value: number | null): string {
  return value === null ? "—" : String(Math.round(value)) + "°";
}

function formatTime(value: number, timezone: string): string {
  return formatUnixTimeInTimeZone(value, timezone);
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
  return value === null ? "—" : String(Math.round(value)) + "%";
}

function weatherKind(code: number | null): WeatherKind {
  if (code === null) return "unknown";
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partly";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  return "unknown";
}

function WeatherIcon({ code, large = false }: { code: number | null; large?: boolean }) {
  const kind = weatherKind(code);
  const className = large ? styles.weatherIconLarge : styles.weatherIcon;
  return (
    <svg className={className + " " + styles["kind" + kind]} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {(kind === "clear" || kind === "partly") ? (
        <>
          <circle className={styles.sunCore} cx="37" cy="23" r="11" />
          <path className={styles.sunRays} d="M37 4v5M37 37v5M18 23h5M51 23h5M23.5 9.5l3.5 3.5M47 33l3.5 3.5M50.5 9.5L47 13" />
        </>
      ) : null}
      {(kind !== "clear" && kind !== "partly" && kind !== "unknown") ? (
        <path className={styles.cloudShape} d="M17 45h30a10 10 0 0 0 .8-20 16 16 0 0 0-30.5-2.4A11 11 0 0 0 17 45Z" />
      ) : null}
      {kind === "partly" ? (
        <path className={styles.cloudShape} d="M13 49h29a9 9 0 0 0 .7-18 14 14 0 0 0-26.5-2A10 10 0 0 0 13 49Z" />
      ) : null}
      {kind === "fog" ? <path className={styles.fogLines} d="M14 51h36M19 57h27" /> : null}
      {kind === "drizzle" ? <path className={styles.rainLines} d="M24 51l-2 4M36 51l-2 4M48 51l-2 4" /> : null}
      {kind === "rain" ? <path className={styles.rainLines} d="M23 50l-4 8M36 50l-4 8M49 50l-4 8" /> : null}
      {kind === "snow" ? (
        <g className={styles.snowLines}>
          <path d="M22 51v9M18 55h8M19 52l6 6M25 52l-6 6" />
          <path d="M42 51v9M38 55h8M39 52l6 6M45 52l-6 6" />
        </g>
      ) : null}
      {kind === "storm" ? <path className={styles.lightning} d="M35 47l-8 10h7l-4 8 13-14h-8l5-4Z" /> : null}
      {kind === "unknown" ? <path className={styles.unknownMark} d="M23 24a9 9 0 1 1 16 6c-3 3-7 4-7 9M32 47v.5" /> : null}
    </svg>
  );
}

function responseAgeCopy(state: ReturnType<typeof getResponseAgeState>, age: number | null): string {
  if (state === "fresh") return age === null ? "Response time unavailable" : "Updated " + age + " min ago";
  if (state === "stale") return age === null ? "Response time unavailable" : "Update is aging · " + age + " min old";
  if (state === "expired") return "Response is older than 90 minutes";
  return "Response timestamp could not be verified";
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className={styles.metric}>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>{value}</strong>
      <span className={styles.metricDetail}>{detail}</span>
    </div>
  );
}

function HourCard({ item, timezone }: { item: HourlyWeather; timezone: string }) {
  const weather = describeWeatherCode(item.weatherCode);
  return (
    <article className={styles.hourCard}>
      <p className={styles.hourTime}>{formatTime(item.time, timezone)}</p>
      <WeatherIcon code={item.weatherCode} />
      <p className={styles.hourTemperature}>{formatTemperature(item.temperatureC)}</p>
      <p className={styles.hourRain}>{precipitationLabel(item.precipitationProbabilityPercent)} precip.</p>
      <p className={styles.hourDescription}>{weather.label}</p>
    </article>
  );
}

function DayRow({ item }: { item: DailyWeather }) {
  const weather = describeWeatherCode(item.weatherCode);
  return (
    <div className={styles.dayRow}>
      <span className={styles.dayName}>{formatDay(item.date)}</span>
      <span className={styles.dayCondition}>
        <WeatherIcon code={item.weatherCode} />
        <span>{weather.label}</span>
      </span>
      <span className={styles.dayRain}>{precipitationLabel(item.precipitationProbabilityPercent)} precip.</span>
      <span className={styles.dayTemperatures}>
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
    const updateAge = () => setAgeMinutes(getResponseAgeMinutes(forecast.sourceResponseTime));
    updateAge();
    const timer = window.setInterval(updateAge, 60_000);
    return () => window.clearInterval(timer);
  }, [forecast]);

  const responseAgeState = getResponseAgeState(ageMinutes);
  const currentCanBePresented = responseAgeState === "fresh" || responseAgeState === "stale";
  const forecastCanBePresented = ageMinutes !== null && ageMinutes <= 360;
  const timezone = forecast?.timezone ?? location.timezone;
  const currentDescription = forecast ? describeWeatherCode(forecast.current.weatherCode) : null;

  return (
    <main className={styles.page}>
      <header className={styles.locationHeader}>
        <div>
          <p className={styles.eyebrow}>LOCAL WEATHER</p>
          <h2 className={styles.locationTitle}>{location.name}</h2>
          <p className={styles.locationSubtitle}>
            {[location.admin1, location.country].filter(Boolean).join(", ")}
            <span aria-hidden="true">·</span>
            {timezone}
          </p>
          <LocalTimeClock timezone={timezone} />
        </div>
        <Link href="/" className={styles.backLink}>Explore another place <span aria-hidden="true">↗</span></Link>
      </header>

      {!forecast ? (
        <section className={styles.noticeCard} role="alert">
          <span className={styles.noticeLabel}>WEATHER DATA UNAVAILABLE</span>
          <h3>We could not load this forecast.</h3>
          <p>{errorMessage ?? "Please try again in a little while. Your location selection remains in this page address."}</p>
          <Link href="/" className={styles.retryLink}>Search another location</Link>
        </section>
      ) : (
        <>
          <section className={styles.freshnessBanner + " " + styles["freshness" + responseAgeState]} aria-live="polite">
            <span className={styles.freshnessStatus}>
              <i aria-hidden="true" />
              <strong>{responseAgeState === "fresh" ? "Fresh response" : responseAgeState === "stale" ? "Aging response" : responseAgeState === "expired" ? "Expired response" : "Unknown response age"}</strong>
              <span>{responseAgeCopy(responseAgeState, ageMinutes)}</span>
            </span>
            <span className={styles.freshnessSource}>SOURCE · OPEN-METEO</span>
          </section>

          {!currentCanBePresented ? (
            <section className={styles.noticeCard} role="status">
              <span className={styles.noticeLabel}>CURRENT CONDITIONS HIDDEN</span>
              <h3>We cannot verify that these conditions are recent.</h3>
              <p>The response is older than 90 minutes, or its HTTP response timestamp is unavailable or invalid. Current values are hidden as a precaution.</p>
            </section>
          ) : (
            <section className={styles.currentCard} aria-label="Current weather conditions">
              <div className={styles.currentMain}>
                <div className={styles.currentText}>
                  <p className={styles.currentKicker}>RIGHT NOW IN {location.name.toUpperCase()}</p>
                  <div className={styles.temperatureRow}>
                    <span className={styles.currentTemperature}>{formatTemperature(forecast.current.temperatureC)}</span>
                    <WeatherIcon code={forecast.current.weatherCode} large />
                  </div>
                  <p className={styles.currentCondition}>{currentDescription?.label}</p>
                  <div className={styles.validTime}>
                    <span>WEATHER VALID AT</span>
                    <strong>{formatTime(forecast.current.time, timezone)}</strong>
                  </div>
                </div>
                <div className={styles.currentAtmosphere} aria-hidden="true">
                  <div className={styles.currentHalo} />
                  <div className={styles.currentOrbit} />
                </div>
              </div>
              <div className={styles.metrics}>
                <Metric
                  label="Feels like"
                  value={formatTemperature(forecast.current.apparentTemperatureC)}
                  detail="Apparent temperature"
                />
                <Metric
                  label="Humidity"
                  value={forecast.current.relativeHumidityPercent === null ? "—" : Math.round(forecast.current.relativeHumidityPercent) + "%"}
                  detail="Relative humidity"
                />
                <Metric
                  label="Daylight"
                  value={forecast.current.isDay === null ? "—" : forecast.current.isDay ? "Day" : "Night"}
                  detail="At this location"
                />
              </div>
            </section>
          )}

          {forecastCanBePresented ? (
            <>
              <section className={styles.forecastSection} aria-labelledby="hourly-title">
                <div className={styles.sectionHeader}>
                  <div>
                    <p className={styles.eyebrow}>HOUR BY HOUR</p>
                    <h3 id="hourly-title">The next 24 hours</h3>
                  </div>
                  <span className={styles.sectionMeta}>LOCAL TIME · PRECIPITATION CHANCE</span>
                </div>
                {forecast.hourly.length > 0 ? (
                  <div className={styles.hourlyTrack}>
                    {forecast.hourly.map((item) => <HourCard key={item.time} item={item} timezone={timezone} />)}
                  </div>
                ) : (
                  <p className={styles.emptyForecast}>Hourly details are not available in this response.</p>
                )}
              </section>

              <section className={styles.forecastSection} aria-labelledby="daily-title">
                <div className={styles.sectionHeader}>
                  <div>
                    <p className={styles.eyebrow}>LOOKING AHEAD</p>
                    <h3 id="daily-title">Seven-day outlook</h3>
                  </div>
                  <span className={styles.sectionMeta}>HIGH / LOW · °C</span>
                </div>
                {forecast.daily.length > 0 ? (
                  <div className={styles.dailyList}>
                    {forecast.daily.map((item) => <DayRow key={item.date} item={item} />)}
                  </div>
                ) : (
                  <p className={styles.emptyForecast}>Daily details are not available in this response.</p>
                )}
              </section>
            </>
          ) : (
            <section className={styles.noticeCard} role="status">
              <span className={styles.noticeLabel}>FORECAST DETAILS HIDDEN</span>
              <h3>The forecast response is too old to display.</h3>
              <p>The last verified response is more than six hours old, or its response timestamp could not be verified. Hourly and daily forecast values are hidden.</p>
            </section>
          )}
        </>
      )}

      <footer className={styles.footer}>
        <p>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Times are shown in {timezone}.</p>
        <p>Response age is based on the HTTP Date header. It is not a measurement of model-run age. This model forecast is not an official PAGASA warning.</p>
      </footer>
    </main>
  );
}

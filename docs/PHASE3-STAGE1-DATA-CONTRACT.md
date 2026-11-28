# Cloudmine Phase 3 — Stage 1 Data Contract

Status: implementation record for `phase-3/stage-1-data-foundations`.

## 1. Canonical location identity

The canonical provider identity is the positive, safe-integer Open-Meteo Geocoding location ID, backed by GeoNames. The route remains `/weather/{id}` for compatibility with existing Phase 2 links. Display name and administrative labels are presentation fields; they are not identity keys.

Each location carries:
- `id`: positive safe-integer provider location ID.
- `countryCode`: uppercase ISO 3166-1 alpha-2 country code.
- `timezone`: valid IANA Time Zone Database identifier.
- `latitude` / `longitude`: validated WGS84 coordinates used for weather retrieval.

The data type is country-neutral, but production search and resolution remain Philippines-only in this stage. The default parsers enforce `PH`; future callers must opt into country-neutral parsing explicitly. A non-Philippine location must supply a valid IANA timezone. The existing `Asia/Manila` fallback is retained only for Philippine records.

Open-Meteo documents the geocoding ID as unique for each location and identifies the country code as ISO-3166-1 alpha-2. See [Geocoding API](https://open-meteo.com/en/docs/geocoding-api).

## 2. Time and timezone contract

- Current and hourly `unixtime` values are UTC instants in seconds. The UI formats them with the canonical location's IANA timezone via `Intl.DateTimeFormat`, allowing the runtime timezone database to apply DST correctly.
- The Forecast API response timezone must resolve to the same canonical IANA zone as the selected location; mismatches are rejected.
- Daily `unixtime` values are converted to calendar-date labels by adding the response's `utc_offset_seconds` before reading the UTC year/month/day. Do not format a daily boundary as an ordinary instant.
- Open-Meteo documents `utc_offset_seconds` as fixed for the response, including across DST transitions. The returned offset is therefore the correct conversion for its daily Unix boundaries; the IANA timezone is used for DST-aware current/hourly display. Tests cover the 2026 Europe/Berlin spring-forward boundary.

References: [Forecast API](https://open-meteo.com/en/docs) and [Open-Meteo API schema](https://github.com/open-meteo/open-meteo/blob/main/openapi/forecast.yml).

## 3. Forecast request and cache identity

A single canonical GET URL is built for every forecast request. Query parameters are sorted before fetch. The identity consists of coordinates, canonical timezone, requested weather variables, units, `timeformat=unixtime`, and the seven-day horizon. Provider ID and display names are intentionally excluded because they do not change the forecast payload for the same request inputs.

Next.js Data Cache remains the shared forecast cache with a 600-second revalidation period. Geocoding retains its 86,400-second revalidation period. The identity test verifies that display-only changes do not create a different forecast URL, while coordinate or timezone changes do.

The current request contains 14 variables: 5 current, 5 hourly, and 4 daily. Open-Meteo's published pricing example uses fractional call weights above ten variables; for this 14-variable, seven-day, one-location request, **1.4 equivalent calls is a planning estimate**, not a provider-side measurement. The exact number of upstream HTTP requests remains uninstrumented. See [Open-Meteo pricing](https://open-meteo.com/en/pricing).

## 4. Freshness semantics (Owner decision D-06)

The response-age clock remains the HTTP `Date` header, not the weather valid time:
- 0–60 minutes: fresh.
- 61–90 minutes: stale.
- More than 90 minutes: suppress current conditions.
- More than six hours: suppress hourly/daily forecasts.
- Missing, invalid, or substantially future-dated HTTP `Date`: age unknown; hide affected values.
- `current.time` remains a separately validated valid-time field. It is not subject to a second 90-minute response-age cutoff.

## 5. Worldwide-search security gate

Worldwide search remains **disabled**. The public `/api/locations` endpoint accepts a search string only; it does not accept a country override and calls the Philippines-only geocoding service, which fixes upstream `countryCode=PH`. The default location parser also rejects non-PH results.

This preserves the Owner's D-01 Philippines-first choice and D-02 mitigation-first decision. Do not add worldwide routes or enable worldwide search until global abuse protection is actually configured, tested against abuse scenarios, shown to be suitable for the Hobby project's limits, and separately approved by the Owner. A local in-process cooldown is not global protection.

## 6. Verification requirements before Stage 2

- GitHub Actions push workflow runs on `phase-3/stage-1-data-foundations`.
- Lint, TypeScript, unit tests, Production build, and build-boundary check pass.
- Preview deployment is READY and its runtime behavior is checked without promoting it to Production.
- `main` remains unchanged; no PR merge, Production deployment, or Vercel settings change is included in Stage 1.

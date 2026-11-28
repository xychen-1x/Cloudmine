# Cloudmine Phase 3 — Stage 1 Data Contract

Status: implementation record for `phase-3/stage-1-data-foundations`. Stage 1 remains open until coordinate coverage, forecast eligibility, and integrated verification are resolved.

## 1. Philippine administrative identity and hierarchy

The canonical identity for Philippine administrative areas is the official ten-digit PSGC code, stored as a string to preserve leading zeroes. The bundled directory covers regions, provinces, the BARMM Special Geographic Area, cities, municipalities, Manila sub-municipalities, and barangays. Search results carry the full administrative path so same-name places are distinguishable.

The dataset is versioned as PSA PSGC 3Q 2026, as of 30 September 2026. PSA reports 18 regions, 82 provinces, 149 cities, 1,493 municipalities, and 42,010 barangays. PSA's 3Q 2026 update (reference 2026-331) corrected one barangay name in Cabanglasan, Bukidnon: Lambangan (PSGC 1001322005) to Lambagan. No hierarchy totals changed.

Primary source and attribution: https://psa.gov.ph/classification/psgc  
The directory records PSA as the source and includes the PSA CC BY 4.0 attribution statement.

### Local directory provenance

The checked-in `src/data/psgc-directory-2026-q3.json` is generated from the versioned `Tenasia/ph-psgc` 2026-Q2 compact search index, with the one official PSA Q3 2026 name correction applied. LGU City/Municipality types are reconciled against the Q3 2026 `PH_Adm3_MuniCities.csv` derived from PSGC-matched administrative data. The source references, PSA update identifier, data vintage, and expected totals are recorded in the JSON metadata.

This is a static, local directory: runtime search and hierarchy navigation do not call the third-party PSGC mirror or an external search API. The directory is deliberately separate from the coordinate catalog; having a valid PSGC code does not itself make a weather forecast eligible.

Special cases:
- BARMM's Special Geographic Area (PSGC 1999900000) is represented separately from the 82 provinces and contains its eight municipalities.
- Manila's 14 sub-municipalities are represented as an intermediate level between City of Manila and its barangays.
- Independent cities and Pateros remain under their appropriate region rather than being forced under a province.

## 2. Routes and compatibility

- Existing GeoNames routes remain `/weather/{GeoNames-ID}` and preserve Phase 2 links and weather behavior.
- New administrative directory routes use `/weather/ph/{10-digit-PSGC-code}`.
- The routes are distinct; PSGC codes are never coerced to numbers in storage or URLs.
- Search is restricted to Philippine PSGC records. Worldwide search remains disabled under Owner decisions D-01 and D-02.

## 3. Coordinate provenance and forecast eligibility

PSGC is an administrative naming and code system; it does not publish verified forecast coordinates for every barangay. A separate coordinate catalog is required before enabling forecasts on new PSGC routes.

Research candidates:
- `faeldon/philippines-json-maps` publishes maps matched to PSGC 3Q 2026. Its underlying administrative boundary geometry is from OCHA's COD-AB release dated 6 November 2023, by NAMRIA and PSA, with subsequent PSGC code/name reconciliation. The underlying boundary data is CC BY-IGO 3.0. Any future redistribution must retain the required NAMRIA/PSA-through-OCHA attribution and licence notice. It must not imply official endorsement.
- The source distinguishes `geom_src=source`, `dissolved`, `plotted`, `approximated`, and `none`. Four barangays have no published boundary: Sultan Corobong, Sultan Panoroganan, Angoyao (Marawi), and Juan-Loreto Tamayo (Tupi). The repository's `complete` distribution approximates those four and their parent remnants; Cloudmine will not treat approximated geometry as verified.
- `Tenasia/ph-psgc` 2026-Q2 provides point-on-surface candidates for about 96% of barangays, derived from the 2023 boundary vintage. Missing points (including Manila and newer barangays) must remain unavailable. The source README suggests falling back to a city point; Cloudmine explicitly rejects that fallback for barangay forecasts.

A limited geometry spot-check compared 210 available point records against 213 matching Q3 2026 low-resolution source polygons in seven municipalities/cities across Nueva Ecija, Batangas, Cebu, and Davao del Sur. All 210 available points fell inside their matching `geom_src=source` polygon; three points were missing. This is a sample check only, not nationwide validation or a claim that the 2023 geometry is current.

Before enabling any PSGC coordinate, the catalog must record:
- PSGC code, boundary release, and coordinate source/version;
- whether the point is point-on-surface or another documented derivation;
- source polygon `geom_src` and exact PSGC match;
- a geometric containment test against the matching boundary;
- missing, approximated, plotted, dissolved, unmatched, or otherwise uncertain geometry status;
- the requested coordinates and Open-Meteo returned forecast-grid coordinates.

No municipality centroid or nearby GeoNames point may be relabelled as a barangay point. No missing point may be imputed from a parent area. No barangay forecast should appear until its coordinate passes the defined eligibility checks.

## 4. Forecast meaning and precision

Open-Meteo provides numerical model forecasts for coordinates, not a direct weather-station measurement at every barangay. Its response may use a forecast-grid cell whose returned latitude/longitude differs from the requested location. The requested point, returned grid point, grid separation, selected model/resolution, and source timestamp should be retained before forecasts are enabled.

When forecasts are introduced on PSGC routes, use wording such as “representative-area forecast” or “model forecast for this location.” Do not call it an actual barangay observation. Direct observations may be shown only when a documented station feed exists and the station name, distance, and observation time are identified.

PAGASA sources should be integrated only through a documented, supported feed. Do not scrape PANaHON or assume an undocumented public API.

## 5. Time and timezone contract

The dashboard distinguishes:
- Local time — the live clock, presentation-only, using the location IANA timezone.
- Weather valid at — the provider's `current.time` for the weather value.
- Response age — derived from the HTTP `Date` header and governed by Owner decision D-06.

Do not replace `current.time` with `Date.now()`. Do not apply a second 90-minute response-age cutoff to `current.time`.

## 6. Forecast request and cache identity

A single canonical GET URL is built for every forecast request. Query parameters are sorted before fetch. The identity consists of coordinates, canonical timezone, requested weather variables, units, `timeformat=unixtime`, and the seven-day horizon. Provider ID and display names are intentionally excluded because they do not change the forecast payload for the same request inputs.

Next.js Data Cache remains the shared forecast cache with a 600-second revalidation period. Legacy geocoding retains its 86,400-second revalidation period.

## 7. Freshness semantics (Owner decision D-06)

The response-age clock remains the HTTP `Date` header, not the weather valid time:
- 0–60 minutes: fresh.
- 61–90 minutes: stale.
- More than 90 minutes: suppress current conditions.
- More than six hours: suppress hourly/daily forecasts.
- Missing, invalid, or substantially future-dated HTTP `Date`: age unknown; hide affected values.
- `current.time` remains a separately validated valid-time field. It is not subject to a second 90-minute response-age cutoff.

## 8. Worldwide-search security gate

Worldwide search remains disabled. Do not add a country override, global geocoding route, or worldwide search option until global abuse protection is configured and tested, shown suitable for the Hobby project's limits, and separately approved by the Owner. A local in-process cooldown is not global protection.

## 9. Verification requirements before Stage 2

- Lint, TypeScript, unit tests, Production build, and build-boundary check pass.
- PSA PSGC Q3 2026 directory metadata and counts match the primary publication; Q3 name correction and administrative edge cases are tested.
- Coordinate provenance and nationwide coverage are validated, or unsupported coordinates remain unavailable.
- Forecast-grid displacement and presentation precision are documented before PSGC weather is enabled.
- Preview deployment is READY and runtime behavior is checked without promoting it to Production.
- Owner smoke test is complete.
- `main` remains unchanged; no PR merge, Production deployment, or Vercel settings change is included in Stage 1.

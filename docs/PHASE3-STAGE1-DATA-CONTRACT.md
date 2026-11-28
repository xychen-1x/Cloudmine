# Cloudmine Phase 3 — Stage 1 Data Contract

Status: implementation record for phase-3/stage-1-data-foundations. Stage 1 remains open until the coordinate source and owner smoke test are complete.

## 1. Philippine administrative identity and hierarchy

The canonical identity for newly searchable Philippine administrative areas is the official 10-digit PSGC code, stored as a string to preserve leading zeroes. Search covers regions, provinces, cities, municipalities, Manila sub-municipalities, and barangays. Results include the full administrative path so same-name barangays are distinguishable.

The baseline release is PSA PSGC 3Q 2026, as of 30 September 2026. PSA reports 18 regions, 82 provinces, 149 cities, 1,493 municipalities, and 42,010 barangays. PSA's website says its published content is licensed CC BY 4.0 unless otherwise stated.

Primary source: https://psa.gov.ph/classification/psgc

### Directory delivery and known deviation

The current implementation queries a read-only third-party mirror of the PSA publication from the server, using its search and hierarchy endpoints. Next.js Data Cache revalidates each upstream request after 24 hours; the browser calls only Cloudmine's own /api/locations endpoint. No country override or worldwide search parameter exists.

This is a deliberate transitional deviation from the planned bundled local PSGC index. The data source is the PSA publication, but the API host is not the PSA. Its availability and update cadence are external dependencies. Before Stage 1 can close, Cloudmine must either:
- replace the mirror with a locally bundled, versioned PSGC search index generated and verified from the PSA workbook; or
- obtain a separate Owner decision accepting the third-party service as a continuing runtime dependency.

The mirror used for integration validation is documented at https://psgc.billyjamesramos.com/docs. It describes the PSA 3Q 2026 release, 10-digit string codes, parent ancestry, HUC and BARMM special cases, and Manila sub-municipalities. This mirror is not an official PSA API.

## 2. Routes and compatibility

- Existing GeoNames routes remain /weather/{GeoNames-ID} and preserve Phase 2 links.
- New administrative directory routes use /weather/ph/{10-digit-PSGC-code}.
- The routes are distinct; PSGC codes are never coerced to numbers.
- Search is restricted to Philippine PSGC records. Worldwide search remains disabled under Owner decisions D-01 and D-02.

## 3. Coordinate provenance and forecast eligibility

PSGC is an administrative naming and code system; it does not itself supply verified forecast coordinates. No coordinate fallback is permitted.

The new PSGC location page deliberately withholds forecast values until the selected area has a verified representative coordinate and documented provenance. In particular, no municipality centroid or nearby GeoNames result may be labelled as barangay weather.

A future coordinate catalog must record at least:
- PSGC code and geographic data release;
- coordinate source and source version;
- coordinate derivation method (for example, a verified point-on-surface inside a matching barangay polygon);
- validation that the point lies inside the intended administrative polygon;
- any geometry gap or unmatched PSGC record.

The 2023 NAMRIA-derived community boundary repository remains a research candidate only. Its documented coverage gaps and stale geometry snapshot prevent treating it as a complete, current source. No boundary or centroid from that repository is shipped in this change.

## 4. Weather source and observation labels

Open-Meteo remains the existing forecast provider for legacy GeoNames routes. Requested coordinates and returned forecast-grid coordinates must be tracked before enabling PSGC-based forecasts. A forecast-grid point is model output, not a station observation.

PAGASA PANaHON's ATMO AI forecast layer is a potential future Philippine-specific source, but Cloudmine will not scrape its map or assume an undocumented public API. PAGASA station observations may be added only through a documented, supported data feed and must identify the station and observation timestamp.

## 5. Time and timezone contract

The dashboard now separates:
- Local time — the live clock generated from the current browser time and the selected IANA timezone. It is presentation-only.
- Weather valid at — the Open-Meteo current.time timestamp for the weather value.
- Response age — derived from the HTTP Date header and governed by Owner decision D-06.

Do not replace current.time with Date.now(). Do not apply a second 90-minute age cutoff to current.time.

## 6. Forecast request and cache identity

A single canonical GET URL is built for every forecast request. Query parameters are sorted before fetch. The identity consists of coordinates, canonical timezone, requested weather variables, units, timeformat=unixtime, and the seven-day horizon. Provider ID and display names are intentionally excluded because they do not change the forecast payload for the same request inputs.

Next.js Data Cache remains the shared forecast cache with a 600-second revalidation period. Legacy geocoding retains its 86,400-second revalidation period.

## 7. Freshness semantics (Owner decision D-06)

The response-age clock remains the HTTP Date header, not the weather valid time:
- 0–60 minutes: fresh.
- 61–90 minutes: stale.
- More than 90 minutes: suppress current conditions.
- More than six hours: suppress hourly/daily forecasts.
- Missing, invalid, or substantially future-dated HTTP Date: age unknown; hide affected values.
- current.time remains a separately validated valid-time field. It is not subject to a second 90-minute response-age cutoff.

## 8. Worldwide-search security gate

Worldwide search remains disabled. Do not add a country override, global geocoding route, or worldwide search option until global abuse protection is configured and tested, shown suitable for the Hobby project's limits, and separately approved by the Owner. A local in-process cooldown is not global protection.

## 9. Verification requirements before Stage 2

- GitHub Actions push workflow runs on phase-3/stage-1-data-foundations.
- Lint, TypeScript, unit tests, Production build, and build-boundary check pass.
- The PSA data release and hierarchy edge cases are checked against the primary source.
- Coordinate source is verified, or unsupported coordinates are explicitly withheld.
- Preview deployment is READY and runtime behavior is checked without promoting it to Production.
- Owner smoke test is complete.
- main remains unchanged; no PR merge, Production deployment, or Vercel settings change is included in Stage 1.

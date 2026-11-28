"use client";

import "@/app/psgc.css";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isPSGCSearchResult, type PSGCSearchResult } from "@/lib/psgc/types";

type SearchResponse = {
  locations?: unknown;
  error?: unknown;
};

function levelLabel(level: string): string {
  switch (level) {
    case "region": return "Region";
    case "province": return "Province";
    case "special-geographic-area": return "Special Geographic Area";
    case "city": return "City";
    case "municipality": return "Municipality";
    case "sub-municipality": return "Sub-municipality";
    case "barangay": return "Barangay";
    default: return "Philippine location";
  }
}

export function LocationSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState<PSGCSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      setLocations([]);

      try {
        const response = await fetch(
          "/api/locations?q=" + encodeURIComponent(normalized),
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;
        const payload: SearchResponse = await response.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!response.ok) {
          throw new Error(
            typeof payload.error === "string"
              ? payload.error
              : "Philippine location search is temporarily unavailable.",
          );
        }
        if (!Array.isArray(payload.locations)) {
          throw new Error("The location search returned an invalid response.");
        }

        setLocations(payload.locations.filter(isPSGCSearchResult).slice(0, 12));
        setOpen(true);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setLocations([]);
        setOpen(true);
        setError(
          caught instanceof Error
            ? caught.message
            : "Philippine location search is temporarily unavailable.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  function selectLocation(location: PSGCSearchResult) {
    setOpen(false);
    setQuery("");
    router.push("/weather/ph/" + encodeURIComponent(location.code));
  }

  const showResults = open && query.trim().length >= 2;

  return (
    <div className="location-search">
      <label className="sr-only" htmlFor="location-search-input">
        Search Philippine regions, provinces, cities, municipalities, and barangays
      </label>
      <div className="search-field">
        <span className="search-symbol" aria-hidden="true">⌕</span>
        <input
          id="location-search-input"
          type="search"
          role="combobox"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLocations([]);
            setError("");
            setOpen(false);
            setLoading(false);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          placeholder="Search any Philippine place, down to barangay"
          autoComplete="off"
          maxLength={80}
          aria-autocomplete="list"
          aria-controls="location-search-options"
          aria-expanded={showResults}
        />
        {loading ? <span className="search-state">Searching…</span> : null}
      </div>

      {showResults && (locations.length > 0 || error || loading) ? (
        <div
          id="location-search-options"
          className="search-results"
          role="listbox"
          aria-label="Philippine places"
        >
          {error ? <p className="search-message" role="status">{error}</p> : null}
          {!error && !loading && locations.length === 0 ? (
            <p className="search-message" role="status">No matching Philippine places found.</p>
          ) : null}
          {locations.map((location) => (
            <button
              className="search-option"
              type="button"
              role="option"
              aria-selected="false"
              key={location.code}
              onClick={() => selectLocation(location)}
            >
              <span className="search-option-name">
                {location.name}
                <span className="search-option-level">{levelLabel(location.level)}</span>
              </span>
              <span className="search-option-place">{location.fullName}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

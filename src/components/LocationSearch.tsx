"use client";

import "@/app/psgc.css";
import { useEffect, useId, useState } from "react";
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
  const inputId = useId();
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState<PSGCSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      setLocations([]);
      setHasSearched(false);
      setActiveIndex(-1);
      setOpen(true);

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
        setHasSearched(true);
        setOpen(true);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setLocations([]);
        setHasSearched(true);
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
    setLocations([]);
    setError("");
    setHasSearched(false);
    setActiveIndex(-1);
    router.push("/weather/ph/" + encodeURIComponent(location.code));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && showPopup) {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (locations.length === 0 || !showPopup) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        current < 0 ? 0 : (current + 1) % locations.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        current < 0 ? locations.length - 1 : (current - 1 + locations.length) % locations.length,
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const selected = locations[activeIndex];
      if (selected) selectLocation(selected);
    }
  }

  const showResults = open && query.trim().length >= 2;
  const showPopup = showResults && (loading || error.length > 0 || hasSearched);
  const hasOptions = showPopup && !loading && !error && locations.length > 0;

  return (
    <div className="location-search">
      <label className="sr-only" htmlFor={inputId}>
        Search Philippine regions, provinces, cities, municipalities, and barangays
      </label>
      <div className="search-field">
        <span className="search-symbol" aria-hidden="true">⌕</span>
        <input
          id={inputId}
          type="search"
          role="combobox"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLocations([]);
            setError("");
            setHasSearched(false);
            setActiveIndex(-1);
            setOpen(false);
            setLoading(false);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onClick={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search any Philippine place, down to barangay"
          autoComplete="off"
          maxLength={80}
          aria-autocomplete="list"
          aria-controls={hasOptions ? listboxId : undefined}
          aria-activedescendant={
            hasOptions && activeIndex >= 0
              ? `${listboxId}-option-${activeIndex}`
              : undefined
          }
          aria-expanded={showPopup}
          aria-busy={loading}
        />
        {loading ? <span className="search-state" aria-hidden="true">Searching…</span> : null}
      </div>

      {showPopup ? (
        <div className="search-results">
          {loading ? (
            <p className="search-message" role="status">Searching Philippine places…</p>
          ) : error ? (
            <p className="search-message" role="status">{error}</p>
          ) : locations.length === 0 && hasSearched ? (
            <p className="search-message" role="status">No matching Philippine places found.</p>
          ) : null}

          {hasOptions ? (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Matching Philippine places"
            >
              {locations.map((location, index) => (
                <div
                  id={`${listboxId}-option-${index}`}
                  className="search-option"
                  role="option"
                  aria-selected={activeIndex === index}
                  key={location.code}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectLocation(location)}
                >
                  <span className="search-option-name">
                    {location.name}
                    <span className="search-option-level">{levelLabel(location.level)}</span>
                  </span>
                  <span className="search-option-place">{location.fullName}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

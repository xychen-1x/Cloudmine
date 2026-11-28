import { notFound } from "next/navigation";
import Link from "next/link";
import { LocationSearch } from "@/components/LocationSearch";
import { LocalTimeClock } from "@/components/LocalTimeClock";
import {
  getPSGCChildren,
  getPSGCLocation,
  PSGCServiceError,
} from "@/lib/psgc/client";
import type {
  PSGCArea,
  PSGCChildSection,
  PSGCLocationDetail,
} from "@/lib/psgc/types";

export const revalidate = 86_400;

function PageHeader() {
  return (
    <header className="weather-topbar">
      <Link className="brand brand-small" href="/" aria-label="Cloudmine home">
        <span className="brand-mark" aria-hidden="true">W</span>
        <span>weathercast</span>
      </Link>
      <div className="page-search"><LocationSearch /></div>
    </header>
  );
}

function formatLevel(level: string): string {
  switch (level) {
    case "region": return "Region";
    case "province": return "Province";
    case "special-geographic-area": return "Special Geographic Area";
    case "city": return "City";
    case "municipality": return "Municipality";
    case "sub-municipality": return "Sub-municipality";
    case "barangay": return "Barangay";
    default: return "Philippine administrative area";
  }
}

function areaSubtitle(area: PSGCArea): string {
  if (area.level === "city" && area.cityClass) {
    return formatLevel(area.level) + " · " + area.cityClass;
  }
  if (area.type) return formatLevel(area.level ?? "") + " · " + area.type;
  return formatLevel(area.level ?? "");
}

function AreaSections({ sections }: { sections: PSGCChildSection[] }) {
  if (sections.length === 0) return null;

  return (
    <div className="admin-hierarchy">
      {sections.map((section) => (
        <section className="admin-hierarchy-section" key={section.title}>
          <div className="section-heading">
            <div>
              <p className="card-kicker">EXPLORE THIS AREA</p>
              <h2>{section.title}</h2>
            </div>
            <span className="section-unit">
              {section.items.length.toLocaleString("en-PH")} places
            </span>
          </div>
          <div className="admin-hierarchy-list">
            {section.items.map((item) => (
              <Link
                className="admin-hierarchy-item"
                href={"/weather/ph/" + encodeURIComponent(item.code)}
                key={item.code}
              >
                <span className="admin-hierarchy-item-name">{item.name}</span>
                <span className="admin-hierarchy-item-type">{areaSubtitle(item)}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default async function PhilippineLocationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!/^\d{10}$/.test(code)) notFound();

  let location: PSGCLocationDetail;
  let sections: PSGCChildSection[];
  try {
    location = await getPSGCLocation(code);
    sections = await getPSGCChildren(location);
  } catch (error) {
    if (error instanceof PSGCServiceError && error.status === 404) notFound();
    throw new Error("Philippine location details are temporarily unavailable.");
  }

  const isBarangay = location.data.level === "barangay";
  const fullName = location.fullName || location.data.name;

  return (
    <>
      <PageHeader />
      <main className="weather-page">
        <div className="weather-page-top" style={{ justifyContent: "flex-end" }}>
          <Link href="/" className="region-pill">PHILIPPINES</Link>
        </div>
        <section className="location-heading">
          <p className="eyebrow">{formatLevel(location.data.level).toUpperCase()}</p>
          <h1>{location.data.name}</h1>
          <p className="location-subtitle">{fullName}</p>
          <LocalTimeClock timezone="Asia/Manila" />
          <p className="psgc-code">PSGC code: {location.data.code}</p>
        </section>

        <section className="notice-card notice-warning" role="status">
          <h2>
            {isBarangay
              ? "Barangay forecast not available yet"
              : "Forecast not available for this exact area yet"}
          </h2>
          <p>
            {isBarangay
              ? "We do not yet have a verified representative coordinate for this barangay. Cloudmine will not substitute the municipality or a nearby place and present it as barangay weather."
              : "This Philippine administrative area is verified in the PSGC directory, but its forecast coordinates have not yet been verified. Cloudmine will not guess a location point or silently substitute another area."}
          </p>
          <p>Forecasts will appear only after a coordinate source and location match are validated.</p>
        </section>

        <AreaSections sections={sections} />

        <footer className="weather-footer">
          <p>
            Local PSGC directory: PSA 3Q 2026, as of 30 September 2026. Source:
            {" "}
            <a
              href="https://psa.gov.ph/classification/psgc"
              target="_blank"
              rel="noreferrer"
            >
              Philippine Statistics Authority
            </a>.
          </p>
          <p>PSA is credited as the source of administrative names and codes.</p>
        </footer>
      </main>
    </>
  );
}

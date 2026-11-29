import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function InsightsPage() {
  return (
    <WorkspacePlaceholder
      kicker="PATTERNS, NOT GUESSWORK"
      title="Insights"
      description="Readable charts and trends derived from forecast data."
      status="INSIGHTS · STAGE 5"
      headline="Forecast-derived insights"
      detail="Charts and trend summaries will be built from supported forecast variables. This page does not introduce a separate data provider or imply historical observations."
      symbol="▥"
    />
  );
}

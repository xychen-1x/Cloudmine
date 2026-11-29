import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function AlertsPage() {
  return (
    <WorkspacePlaceholder
      kicker="STAY INFORMED"
      title="Alerts"
      description="A clear place for official warnings and weather notifications."
      status="ALERTS · STAGE 5"
      headline="Official sources first"
      detail="The initial Philippines experience will link to PAGASA sources rather than scrape undocumented services. Alert delivery and any non-Philippine behavior require separate validation."
      symbol="◉"
    />
  );
}

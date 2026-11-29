import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function MapsPage() {
  return (
    <WorkspacePlaceholder
      kicker="WEATHER, IN PLACE"
      title="Maps"
      description="A geographic view of weather patterns and conditions."
      status="MAPS · LATER PHASE"
      headline="Map provider review comes first"
      detail="Cloudmine will add maps only after provider licensing, usage quotas, accessibility, performance, and fallback behavior have been reviewed and approved. No map provider is loaded in this stage."
      symbol="⌖"
    />
  );
}

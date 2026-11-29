import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function SettingsPage() {
  return (
    <WorkspacePlaceholder
      kicker="MAKE IT YOURS"
      title="Settings"
      description="Control how Cloudmine presents weather information."
      status="SETTINGS · STAGE 4"
      headline="Preferences are built next"
      detail="Theme, units, default location, and last-selected location will be introduced with explicit storage and hydration safeguards."
      symbol="⚙"
    />
  );
}

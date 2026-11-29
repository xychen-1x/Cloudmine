import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function SavedLocationsPage() {
  return (
    <WorkspacePlaceholder
      kicker="YOUR PLACES"
      title="Saved locations"
      description="Keep the places you check most within easy reach."
      status="SAVED LOCATIONS · STAGE 4"
      headline="Your location list is coming next"
      detail="The saved-location experience will use versioned local storage, support up to 20 locations, and handle unavailable or outdated browser data safely."
      symbol="☆"
    />
  );
}

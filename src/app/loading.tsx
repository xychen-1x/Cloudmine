export default function Loading() {
  return (
    <main className="workspace-page" aria-label="Loading page" aria-busy="true">
      <div className="loading-skeleton loading-title" />
      <div className="loading-skeleton loading-copy" />
      <div className="loading-skeleton loading-panel" />
    </main>
  );
}

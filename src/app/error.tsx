"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="workspace-page" role="alert">
      <p className="eyebrow">CLOUDMINE / RECOVERY</p>
      <h1>That did not load correctly.</h1>
      <p className="workspace-description">The page encountered an unexpected error. Your location and weather data have not been changed.</p>
      <button className="workspace-retry" type="button" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}

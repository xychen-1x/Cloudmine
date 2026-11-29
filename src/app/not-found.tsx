import Link from "next/link";

export default function NotFound() {
  return (
    <main className="workspace-page">
      <p className="eyebrow">CLOUDMINE / 404</p>
      <h1>We could not find that page.</h1>
      <p className="workspace-description">The address may have changed, or the location may not be in the directory.</p>
      <Link className="workspace-retry" href="/">Return home</Link>
    </main>
  );
}

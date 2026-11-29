type Props = {
  kicker: string;
  title: string;
  description: string;
  status: string;
  headline: string;
  detail: string;
  symbol: string;
};

export function WorkspacePlaceholder({
  kicker,
  title,
  description,
  status,
  headline,
  detail,
  symbol,
}: Props) {
  return (
    <main className="workspace-page">
      <header className="workspace-page-heading">
        <p className="eyebrow">{kicker}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      <section className="workspace-placeholder" aria-labelledby="workspace-placeholder-title">
        <span className="workspace-placeholder-symbol" aria-hidden="true">{symbol}</span>
        <span className="workspace-status">{status}</span>
        <h2 id="workspace-placeholder-title">{headline}</h2>
        <p>{detail}</p>
      </section>
    </main>
  );
}

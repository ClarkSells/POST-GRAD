export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="panel error-state">
      <div>
        <span className="eyebrow">Runtime check</span>
        <h2>Local data did not load</h2>
        <p>{message}</p>
      </div>
      <button className="primary-button" onClick={onRetry}>
        Retry
      </button>
    </section>
  );
}


import { SignalCard } from "./SignalCard";
import { classNames } from "../lib/formatUtils";

export function InsightBoard({
  items
}: {
  items: Array<{
    eyebrow: string;
    title: string;
    detail: string;
    meta?: string;
    tone?: string;
  }>;
}) {
  return (
    <section className="insight-board">
      {items.map((item) => (
        <article className={classNames("insight-card", item.tone && `insight-${item.tone}`)} key={`${item.eyebrow}-${item.title}`}>
          <div>
            <span className="eyebrow">{item.eyebrow}</span>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </div>
          {item.meta ? <span className="insight-meta">{item.meta}</span> : null}
        </article>
      ))}
    </section>
  );
}


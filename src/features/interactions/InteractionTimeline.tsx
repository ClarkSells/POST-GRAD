import type { Interaction } from "../../types";
import { formatDate } from "../../lib/dateUtils";

type InteractionTimelineProps = {
  interactions: Interaction[];
  onEdit: (interaction: Interaction) => void;
};

export function InteractionTimeline({ interactions, onEdit }: InteractionTimelineProps) {
  if (interactions.length === 0) {
    return null;
  }

  return (
    <div className="timeline">
      <span className="eyebrow">Timeline</span>
      {interactions.map((item) => (
        <button className="timeline-item" key={item.id} onClick={() => onEdit(item)}>
          <strong>{item.interaction_type}</strong>
          <span>{formatDate(item.date)}</span>
          <p>{item.summary}</p>
        </button>
      ))}
    </div>
  );
}

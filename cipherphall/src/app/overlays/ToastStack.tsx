import { QuestView, ProgressionView } from "../state/types";

type ToastStackProps = {
  quest: QuestView | null;
  progression: ProgressionView | null;
};

type ToastItem = {
  id: string;
  title: string;
  detail: string;
  tone: "success" | "warning" | "neutral";
};

const ToastStack = ({ quest, progression }: ToastStackProps) => {
  const items: ToastItem[] = [];

  if (quest?.status === "success") {
    items.push({
      id: "quest-complete",
      title: "Quest Complete",
      detail: `${quest.title} rewards cleared.`,
      tone: "success",
    });
  } else if (quest?.status === "failed") {
    items.push({
      id: "quest-failed",
      title: "Quest Failed",
      detail: `${quest.title} flagged for retry.`,
      tone: "warning",
    });
  }

  if (progression?.deck.streetdeckOwned) {
    items.push({
      id: "deck-unlock",
      title: "Streetdeck Online",
      detail: "Program slots available for upgrades.",
      tone: "neutral",
    });
  }

  if (items.length === 0) {
    return (
      <section className="toast-stack toast-stack--empty">
        <span className="toast-stack__label">Unlock Toasts</span>
        <p>Quest unlocks and deck upgrades surface here.</p>
      </section>
    );
  }

  return (
    <section className="toast-stack">
      <span className="toast-stack__label">Unlock Toasts</span>
      <div className="toast-stack__list">
        {items.map((item) => (
          <div key={item.id} className={`toast toast--${item.tone}`}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </div>
            <span className="toast__pulse" aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default ToastStack;

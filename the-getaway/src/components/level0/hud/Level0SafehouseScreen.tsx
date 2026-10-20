import { useEffect, useRef } from 'react';
import './Level0SafehouseScreen.css';

export interface Level0SafehouseAction {
  key: string;
  testId: string;
  label: string;
  /** Time cost in the F0 format, or a reason when the action is unavailable. */
  detail?: string;
  disabled: boolean;
  onClick: () => void;
}

export interface Level0SafehouseScreenProps {
  ukrainian: boolean;
  clock: string;
  tierLabel: string;
  /** Wait, rest and research: actions that cost world time. */
  timeActions: readonly Level0SafehouseAction[];
  /** Departure, validation, dossier, George and leaving, from the operation's safehouse node. */
  choices: readonly Level0SafehouseAction[];
}

// Inside the safehouse: the hero has walked through the door; the world waits outside.
const Level0SafehouseScreen = ({ ukrainian, clock, tierLabel, timeActions, choices }: Level0SafehouseScreenProps) => {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => previous?.focus();
  }, []);

  const row = (action: Level0SafehouseAction) => (
    <li key={action.key}>
      <button
        type="button"
        className="level0-safehouse__action"
        data-testid={action.testId}
        disabled={action.disabled}
        onClick={action.onClick}
      >
        <span>{action.label}</span>
        {action.detail ? <em data-cost={action.disabled ? undefined : 'true'}>{action.detail}</em> : null}
      </button>
    </li>
  );

  return (
    <>
      <div className="level0-safehouse__scrim" aria-hidden="true" />
      <section
        ref={panelRef}
        className="level0-safehouse"
        data-testid="level0-safehouse"
        role="dialog"
        aria-modal="true"
        aria-labelledby="level0-safehouse-title"
      >
        <header className="level0-safehouse__head">
          <h2 id="level0-safehouse-title">{ukrainian ? 'Сховок' : 'Safehouse'}</h2>
          <span>{clock} · {tierLabel}</span>
        </header>
        <ul className="level0-safehouse__list">{timeActions.map(row)}</ul>
        <ul className="level0-safehouse__list level0-safehouse__list--choices">{choices.map(row)}</ul>
      </section>
    </>
  );
};

export default Level0SafehouseScreen;

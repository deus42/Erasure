import { useEffect, useRef, useState, type ReactNode } from 'react';
import './Level0SafehouseScreen.css';

const SAFEHOUSE_ROOM_IMAGE = '/environment/august/safehouse-room.png';

export type Level0SafehouseTone = 'amber' | 'cyan' | 'muted';

/** One place in the room the hero can use: its label, its cost or status line, and what it does. */
export interface Level0SafehouseHotspot {
  testId: string;
  label: string;
  /** The cost when the action is open, or why it is closed. */
  status: string;
  tone: Level0SafehouseTone;
  disabled: boolean;
  onSelect: () => void;
}

export interface Level0SafehouseResearchOption {
  id: string;
  testId: string;
  label: string;
  cost: string;
  onSelect: () => void;
}

export interface Level0SafehouseScreenProps {
  ukrainian: boolean;
  clock: string;
  tierLabel: string;
  /** Lira's receipt is in hand: the reconciliation sheet (children) lies over the room and the hotspots wait. */
  reconciling: boolean;
  rest: Level0SafehouseHotspot;
  /** Desk notes. With two open options the hotspot opens a small inline choice instead of acting. */
  research: Omit<Level0SafehouseHotspot, 'onSelect'> & { options: readonly Level0SafehouseResearchOption[] };
  terminal: Level0SafehouseHotspot;
  onLeave: () => void;
  children?: ReactNode;
}

const isDigit = (event: KeyboardEvent, digit: number): boolean =>
  event.key === String(digit) || event.code === `Digit${digit}`;

// The room above the café: a painted interior with three places to use and the rain outside the window.
const Level0SafehouseScreen = ({
  ukrainian,
  clock,
  tierLabel,
  reconciling,
  rest,
  research,
  terminal,
  onLeave,
  children,
}: Level0SafehouseScreenProps) => {
  const stageRef = useRef<HTMLElement>(null);
  const [researchOpen, setResearchOpen] = useState(false);
  const researchChoice = researchOpen && !reconciling && research.options.length > 1;

  const selectResearch = () => {
    if (research.disabled || research.options.length === 0) return;
    if (research.options.length === 1) research.options[0].onSelect();
    else setResearchOpen((open) => !open);
  };

  // Focus the first open place when the room appears, and give focus back on the way out.
  useEffect(() => {
    if (reconciling) return undefined;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stageRef.current?.querySelector<HTMLButtonElement>('.level0-safehouse__spot:not(:disabled)')?.focus();
    return () => previous?.focus();
  }, [reconciling]);

  // 1, 2, 3 and Esc, by key or by physical key, so a Ukrainian layout works the same.
  // Capture phase: Esc leaves once here instead of also reaching the shell's conversation handler.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      // While the reconciliation board is open, it owns Escape (clear selection first, then leave).
      if (reconciling) return;
      if (event.key === 'Escape' || event.code === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (researchChoice) setResearchOpen(false);
        else onLeave();
        return;
      }
      if (researchChoice) {
        const option = research.options.find((_, index) => isDigit(event, index + 1));
        if (!option) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        setResearchOpen(false);
        option.onSelect();
        return;
      }
      const spot = isDigit(event, 1) ? 'rest' : isDigit(event, 2) ? 'research' : isDigit(event, 3) ? 'terminal' : null;
      if (!spot) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (spot === 'rest' && !rest.disabled) rest.onSelect();
      if (spot === 'research') selectResearch();
      if (spot === 'terminal' && !terminal.disabled) terminal.onSelect();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const spot = (key: string, hotspot: Omit<Level0SafehouseHotspot, 'onSelect'>, onSelect: () => void, expanded?: boolean) => (
    <button
      type="button"
      className={`level0-safehouse__spot level0-safehouse__spot--${key}`}
      data-testid={hotspot.testId}
      data-tone={hotspot.tone}
      disabled={hotspot.disabled}
      aria-expanded={expanded}
      aria-keyshortcuts={key === 'rest' ? '1' : key === 'research' ? '2' : '3'}
      onClick={onSelect}
    >
      <i className="level0-safehouse__dot" aria-hidden="true" />
      <span className="level0-safehouse__spot-text">
        <span className="level0-safehouse__spot-label">{hotspot.label}</span>
        <span className="level0-safehouse__spot-status">{hotspot.status}</span>
      </span>
    </button>
  );

  return (
    <section
      ref={stageRef}
      className={`level0-safehouse${reconciling ? ' is-reconciling' : ''}`}
      data-testid="level0-safehouse"
      role={reconciling ? undefined : 'dialog'}
      aria-modal={reconciling ? undefined : true}
      aria-labelledby="level0-safehouse-title"
    >
      <img className="level0-safehouse__backdrop" src={SAFEHOUSE_ROOM_IMAGE} alt="" data-testid="safehouse-room" />
      <div className="level0-safehouse__vignette" aria-hidden="true" />

      <header className="level0-safehouse__head">
        <h2 id="level0-safehouse-title">{ukrainian ? "Сховок · Кімната над кав’ярнею" : "Safehouse · Room above the café"}</h2>
        <span>{clock} · {tierLabel}</span>
      </header>

      {reconciling ? null : (
        <>
          <div className="level0-safehouse__spots">
            {spot('rest', rest, rest.onSelect)}
            <div className="level0-safehouse__research">
              {spot('research', research, selectResearch, research.options.length > 1 ? researchChoice : undefined)}
              {researchChoice ? (
                <ul className="level0-safehouse__choice" aria-label={ukrainian ? "Що тобі потрібно?" : "What do you need?"}>
                  {research.options.map((option, index) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        className="level0-safehouse__option"
                        data-testid={option.testId}
                        onClick={() => {
                          setResearchOpen(false);
                          option.onSelect();
                        }}
                      >
                        <kbd>{index + 1}</kbd>
                        <span>{option.label}</span>
                        <em>{option.cost}</em>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            {spot('terminal', terminal, terminal.onSelect)}
          </div>

          <footer className="level0-safehouse__foot">
            <span><kbd data-tone="amber">1</kbd>{ukrainian ? "Посидіти й подихати" : "Sit and breathe"}</span>
            <span><kbd data-tone="amber">2</kbd>{ukrainian ? "Перебрати все, що знаєш" : "Go through what you know"}</span>
            <span><kbd data-tone="cyan">3</kbd>{ukrainian ? "Сісти за термінал" : "Use the terminal"}</span>
            <button type="button" className="level0-safehouse__leave" data-testid="safehouse-leave" onClick={onLeave}>
              {ukrainian ? "Вийти надвір" : "Go back outside"} <kbd>Esc</kbd>
            </button>
          </footer>
        </>
      )}

      {children}
    </section>
  );
};

export default Level0SafehouseScreen;

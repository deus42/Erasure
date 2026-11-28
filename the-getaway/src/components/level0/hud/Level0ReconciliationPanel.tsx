import { useEffect, useRef, useState } from 'react';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import './Level0ReconciliationPanel.css';

/** How long both lot numbers hold their highlight before the discrepancy is logged. */
const LOCK_IN_MILLISECONDS = 400;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Level0ReconciliationPanelProps {
  ukrainian: boolean;
  clock: string;
  tierLabel: string;
  /** The Cold Iron manifest was copied at the locker: it rides along as an attachment. */
  manifestCopied: boolean;
  /** Why the discrepancy cannot be logged right now, or null when it can. */
  blockedReason: string | null;
  onExpose: () => void;
  onOtherActions: () => void;
  onLeave: () => void;
}

// Slice step 7: back at the safehouse with Lira's receipt, the hero sets the clinic's
// paper against the warehouse's own extract. One decision, no scrolling.
const Level0ReconciliationPanel = ({
  ukrainian,
  clock,
  tierLabel,
  manifestCopied,
  blockedReason,
  onExpose,
  onOtherActions,
  onLeave,
}: Level0ReconciliationPanelProps) => {
  const say = (id: Level0DialogueLineId) => dialogueLine(id, ukrainian);
  const panelRef = useRef<HTMLElement>(null);
  const timerRef = useRef<number | null>(null);
  const [locking, setLocking] = useState(false);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      previous?.focus();
    };
  }, []);

  const expose = () => {
    if (blockedReason !== null || locking) return;
    setLocking(true);
    timerRef.current = window.setTimeout(onExpose, prefersReducedMotion() ? 0 : LOCK_IN_MILLISECONDS);
  };

  return (
    <>
      <div className="level0-reconcile__scrim" aria-hidden="true" />
      <section
        ref={panelRef}
        className="level0-reconcile"
        data-testid="level0-reconciliation"
        data-locking={locking ? 'true' : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="level0-reconcile-title"
      >
        <header className="level0-reconcile__head">
          <h2 id="level0-reconcile-title">{say('reconcile.title')}</h2>
          <span>{clock} · {tierLabel}</span>
        </header>

        <div className="level0-reconcile__cards">
          <article className="level0-reconcile__card level0-reconcile__card--receipt">
            <p className="level0-reconcile__kicker">{say('reconcile.receipt.kicker')}</p>
            <p className="level0-reconcile__lot" data-testid="reconciliation-lot-receipt">{say('reconcile.receipt.lot')}</p>
            <p className="level0-reconcile__detail">{say('reconcile.receipt.detail')}</p>
            <p className="level0-reconcile__sign">{say('reconcile.receipt.sign')}</p>
          </article>

          <span className="level0-reconcile__versus" aria-hidden="true">≠</span>

          <article className="level0-reconcile__card level0-reconcile__card--extract">
            <p className="level0-reconcile__kicker">{say('reconcile.extract.kicker')}</p>
            <p className="level0-reconcile__lot" data-testid="reconciliation-lot-extract">{say('reconcile.extract.lot')}</p>
            <p className="level0-reconcile__detail">{say('reconcile.extract.text')}</p>
            {manifestCopied ? (
              <span className="level0-reconcile__chip" data-testid="reconciliation-manifest">{say('reconcile.extract.manifest')}</span>
            ) : null}
            <p className="level0-reconcile__query">{say('reconcile.extract.query')}</p>
          </article>
        </div>

        <footer className="level0-reconcile__foot">
          <button
            type="button"
            className="level0-reconcile__expose"
            data-testid="safehouse-choice-validate"
            disabled={blockedReason !== null}
            aria-busy={locking || undefined}
            onClick={expose}
          >
            {say('reconcile.expose')}
          </button>
          {blockedReason !== null ? (
            <p className="level0-reconcile__reason" data-testid="reconciliation-blocked">{blockedReason}</p>
          ) : null}
          <div className="level0-reconcile__quiet">
            <button type="button" data-testid="reconciliation-other" disabled={locking} onClick={onOtherActions}>
              {say('reconcile.other')}
            </button>
            <button type="button" data-testid="safehouse-choice-leave" disabled={locking} onClick={onLeave}>
              {say('reconcile.leave')} <span className="level0-reconcile__key">Esc</span>
            </button>
          </div>
        </footer>
      </section>
    </>
  );
};

export default Level0ReconciliationPanel;

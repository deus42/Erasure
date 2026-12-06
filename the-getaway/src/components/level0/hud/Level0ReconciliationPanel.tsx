import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { playLevel0Sample } from '../../../game/feedback/audioCues';
import type { ColdIronState } from '../../../game/level0/episode/hidzuOperation';
import './Level0ReconciliationPanel.css';

/** How long the stamp holds on the sheet before the ending takes over. */
const LOCK_IN_MILLISECONDS = 480;
/** How long a wrong pair shakes before the fields settle again. */
const MISMATCH_MILLISECONDS = 360;
/** The two contradictions that must be linked before the discrepancy can be logged. */
const CORE_PAIRS = ['lot', 'custody'] as const;

type PairId = 'lot' | 'custody' | 'coldiron';
type Side = 'receipt' | 'extract';

interface Selection {
  side: Side;
  pair: PairId;
}

interface Mismatch {
  receipt: PairId;
  extract: PairId;
}

interface Link {
  pair: PairId;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

type FeedbackId = Extract<Level0DialogueLineId, `reconcile.feedback.${string}`>;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const coldIronVisible = (evidence: ColdIronState): boolean =>
  evidence === 'manifest_recognized' || evidence === 'manifest_copied';

const restingFeedback = (linked: readonly PairId[], showColdIron: boolean): FeedbackId => {
  const coreDone = CORE_PAIRS.every(core => linked.includes(core));
  if (coreDone) return showColdIron && !linked.includes('coldiron') ? 'reconcile.feedback.readyCold' : 'reconcile.feedback.ready';
  if (CORE_PAIRS.some(core => linked.includes(core))) return 'reconcile.feedback.one';
  if (linked.includes('coldiron')) return 'reconcile.feedback.cold';
  return 'reconcile.feedback.idle';
};

/** A gentle S-curve from the receipt pin to the extract pin. */
const linkPath = ({ x1, y1, x2, y2 }: Link): string => {
  const pull = (x2 - x1) * 0.5;
  return `M ${x1} ${y1} C ${x1 + pull} ${y1}, ${x2 - pull} ${y2}, ${x2} ${y2}`;
};

export interface Level0ReconciliationPanelProps {
  ukrainian: boolean;
  clock: string;
  tierLabel: string;
  /** What the hero knows about Cold Iron: a recognized or copied manifest adds an optional third link. */
  coldIronEvidence: ColdIronState;
  /** Why the discrepancy cannot be logged right now, or null when it can. */
  blockedReason: string | null;
  onExpose: () => void;
  onOtherActions: () => void;
  onLeave: () => void;
}

// Slice step 7: back at the safehouse with Lira's receipt, the hero pairs each line on the
// clinic's paper with the warehouse line that denies it. Two links unlock the one decision.
const Level0ReconciliationPanel = ({
  ukrainian,
  clock,
  tierLabel,
  coldIronEvidence,
  blockedReason,
  onExpose,
  onOtherActions,
  onLeave,
}: Level0ReconciliationPanelProps) => {
  const say = (id: Level0DialogueLineId) => dialogueLine(id, ukrainian);
  const panelRef = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef(new Map<string, HTMLSpanElement>());
  const lockTimerRef = useRef<number | null>(null);
  const mismatchTimerRef = useRef<number | null>(null);
  const [locking, setLocking] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [linked, setLinked] = useState<PairId[]>([]);
  const [mismatch, setMismatch] = useState<Mismatch | null>(null);
  const [feedback, setFeedback] = useState<FeedbackId>('reconcile.feedback.idle');
  const [board, setBoard] = useState({ width: 0, height: 0 });
  const [links, setLinks] = useState<Link[]>([]);

  const showColdIron = coldIronVisible(coldIronEvidence);
  const coreLinked = CORE_PAIRS.filter(pair => linked.includes(pair)).length;
  const ready = coreLinked === CORE_PAIRS.length;
  const canExpose = ready && blockedReason === null && !locking;

  const selectionRef = useRef(selection);
  const lockingRef = useRef(locking);
  const linkedRef = useRef(linked);
  const showColdIronRef = useRef(showColdIron);
  const onLeaveRef = useRef(onLeave);
  useLayoutEffect(() => {
    selectionRef.current = selection;
    lockingRef.current = locking;
    linkedRef.current = linked;
    showColdIronRef.current = showColdIron;
    onLeaveRef.current = onLeave;
  }, [selection, locking, linked, showColdIron, onLeave]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => {
      if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current);
      if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
      previous?.focus();
    };
  }, []);

  // Sole Escape owner while the board is mounted: drop a selection first, hold during the stamp, otherwise leave.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key !== 'Escape' && event.code !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (lockingRef.current) return;
      if (selectionRef.current) {
        setSelection(null);
        setFeedback(restingFeedback(linkedRef.current, showColdIronRef.current));
        return;
      }
      onLeaveRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // Lines land on the pin centers, measured against the board.
  const measure = useCallback(() => {
    const boardElement = boardRef.current;
    if (!boardElement) return;
    const origin = boardElement.getBoundingClientRect();
    const centre = (key: string) => {
      const box = pinRefs.current.get(key)?.getBoundingClientRect();
      return box ? { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top } : null;
    };
    const next: Link[] = [];
    for (const pair of linked) {
      const from = centre(`receipt-${pair}`);
      const to = centre(`extract-${pair}`);
      if (from && to) next.push({ pair, x1: from.x, y1: from.y, x2: to.x, y2: to.y });
    }
    setBoard({ width: origin.width, height: origin.height });
    setLinks(next);
  }, [linked]);

  useLayoutEffect(() => {
    measure();
  }, [measure, showColdIron, ukrainian]);

  useEffect(() => {
    const boardElement = boardRef.current;
    if (!boardElement) return undefined;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
    observer?.observe(boardElement);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const flagMismatch = (receipt: PairId, extract: PairId) => {
    if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
    setMismatch({ receipt, extract });
    setFeedback(receipt === 'coldiron' || extract === 'coldiron' ? 'reconcile.feedback.mismatchCold' : 'reconcile.feedback.mismatch');
    mismatchTimerRef.current = window.setTimeout(() => {
      setMismatch(null);
      mismatchTimerRef.current = null;
    }, MISMATCH_MILLISECONDS);
  };

  const lockPair = (pair: PairId) => {
    const next = [...linked, pair];
    setLinked(next);
    playLevel0Sample('latch-tick', 0.22);
    const coreDone = CORE_PAIRS.every(core => next.includes(core));
    if (pair === 'coldiron') setFeedback('reconcile.feedback.cold');
    else if (!coreDone) setFeedback('reconcile.feedback.one');
    else setFeedback(showColdIron && !next.includes('coldiron') ? 'reconcile.feedback.readyCold' : 'reconcile.feedback.ready');
  };

  const pick = (side: Side, pair: PairId) => {
    if (locking || linked.includes(pair)) return;
    if (!selection || selection.side === side) {
      const same = selection?.side === side && selection.pair === pair;
      setSelection(same ? null : { side, pair });
      setFeedback(same ? restingFeedback(linked, showColdIron) : 'reconcile.feedback.selected');
      return;
    }
    setSelection(null);
    if (selection.pair === pair) {
      lockPair(pair);
      return;
    }
    const receipt = side === 'receipt' ? pair : selection.pair;
    const extract = side === 'extract' ? pair : selection.pair;
    flagMismatch(receipt, extract);
  };

  const expose = () => {
    if (!canExpose) return;
    setSelection(null);
    setLocking(true);
    playLevel0Sample('paper-stamp', 0.48);
    lockTimerRef.current = window.setTimeout(onExpose, prefersReducedMotion() ? 0 : LOCK_IN_MILLISECONDS);
  };

  const setPin = (key: string) => (element: HTMLSpanElement | null) => {
    if (element) pinRefs.current.set(key, element);
    else pinRefs.current.delete(key);
  };

  const field = (side: Side, pair: PairId, children: ReactNode) => {
    const isLinked = linked.includes(pair);
    const isSelected = selection?.side === side && selection.pair === pair;
    const isMismatch = mismatch?.[side] === pair;
    return (
      <button
        type="button"
        className={`level0-reconcile__field level0-reconcile__field--${pair}`}
        data-testid={`reconcile-field-${side}-${pair}`}
        data-selected={isSelected ? 'true' : undefined}
        data-linked={isLinked ? 'true' : undefined}
        data-mismatch={isMismatch ? 'true' : undefined}
        aria-pressed={isSelected}
        aria-disabled={isLinked || locking || undefined}
        onClick={() => pick(side, pair)}
      >
        {children}
        <span className="level0-reconcile__pin" ref={setPin(`${side}-${pair}`)} aria-hidden="true" />
      </button>
    );
  };

  const manifestLine = coldIronEvidence === 'manifest_copied' ? say('reconcile.extract.manifest') : say('reconcile.extract.manifestSeen');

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
          <span className="level0-reconcile__meta">
            <span className="level0-reconcile__progress" data-testid="reconciliation-progress" data-ready={ready ? 'true' : undefined}>
              {coreLinked}/{CORE_PAIRS.length}
              {linked.includes('coldiron') ? ` ${say('reconcile.progress.coldiron')}` : ''}
            </span>
            <span>{clock} · {tierLabel}</span>
          </span>
        </header>

        <p className="level0-reconcile__feedback" data-testid="reconciliation-feedback" aria-live="polite">
          <span className="level0-reconcile__speaker">{say('reconcile.george')}</span>
          {say(feedback)}
        </p>

        <div
          ref={boardRef}
          className="level0-reconcile__board"
          data-coldiron={showColdIron ? 'true' : undefined}
        >
          <article className="level0-reconcile__card level0-reconcile__card--receipt">
            <p className="level0-reconcile__kicker">{say('reconcile.receipt.kicker')}</p>
            {field('receipt', 'lot', (
              <>
                <span className="level0-reconcile__lot" data-testid="reconciliation-lot-receipt">{say('reconcile.receipt.lot')}</span>
                <span className="level0-reconcile__sub">{say('reconcile.receipt.seal')}</span>
              </>
            ))}
            {field('receipt', 'custody', (
              <>
                <span className="level0-reconcile__primary">{say('reconcile.receipt.custody')}</span>
                <span className="level0-reconcile__sub level0-reconcile__sub--sign">{say('reconcile.receipt.sign')}</span>
              </>
            ))}
            {showColdIron ? field('receipt', 'coldiron', (
              <>
                <span className="level0-reconcile__primary">{say('reconcile.receipt.coldiron')}</span>
                <span className="level0-reconcile__sub">{say('reconcile.receipt.coldironSub')}</span>
              </>
            )) : null}
          </article>

          <div className="level0-reconcile__gutter" aria-hidden="true" />

          <article className="level0-reconcile__card level0-reconcile__card--extract">
            <p className="level0-reconcile__kicker">{say('reconcile.extract.kicker')}</p>
            {field('extract', 'lot', (
              <>
                <span className="level0-reconcile__lot" data-testid="reconciliation-lot-extract">{say('reconcile.extract.lot')}</span>
                <span className="level0-reconcile__sub">{say('reconcile.extract.lotSub')}</span>
              </>
            ))}
            {field('extract', 'custody', (
              <>
                <span className="level0-reconcile__primary">{say('reconcile.extract.custody')}</span>
                <span className="level0-reconcile__sub">{say('reconcile.extract.query')}</span>
              </>
            ))}
            {showColdIron ? field('extract', 'coldiron', (
              <>
                <span className="level0-reconcile__primary" data-testid="reconciliation-manifest">{manifestLine}</span>
                <span className="level0-reconcile__sub">{say('reconcile.extract.coldironSub')}</span>
              </>
            )) : null}
          </article>

          <svg
            className="level0-reconcile__svg"
            width={board.width}
            height={board.height}
            viewBox={`0 0 ${Math.max(board.width, 1)} ${Math.max(board.height, 1)}`}
            aria-hidden="true"
          >
            {links.map(link => {
              const bonus = link.pair === 'coldiron';
              const midX = (link.x1 + link.x2) / 2;
              const midY = (link.y1 + link.y2) / 2;
              return (
                <g
                  key={link.pair}
                  className={`level0-reconcile__link${bonus ? ' level0-reconcile__link--bonus' : ''}`}
                  data-testid={`reconcile-link-${link.pair}`}
                >
                  <path className="level0-reconcile__line" d={linkPath(link)} pathLength={1} />
                  <circle className="level0-reconcile__badge" cx={midX} cy={midY} r={10} />
                  <text className="level0-reconcile__badge-mark" x={midX} y={midY} textAnchor="middle" dominantBaseline="central">
                    {bonus ? '+' : '≠'}
                  </text>
                </g>
              );
            })}
          </svg>

          {locking ? (
            <div className="level0-reconcile__stamp" data-testid="reconciliation-stamp" aria-hidden="true">
              <span>{say('reconcile.stamp')}</span>
            </div>
          ) : null}
        </div>

        <footer className="level0-reconcile__foot">
          <button
            type="button"
            className="level0-reconcile__expose"
            data-testid="safehouse-choice-validate"
            disabled={!ready || blockedReason !== null}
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

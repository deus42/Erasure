import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { playLevel0Sample } from '../../../game/feedback/audioCues';
import type { ColdIronState } from '../../../game/level0/episode/hidzuOperation';
import './Level0ReconciliationPanel.css';

/** How long the stamp holds on the sheet before the ending takes over. */
const LOCK_IN_MILLISECONDS = 480;
/** How long a wrong pair shakes before the fields settle again. */
const MISMATCH_MILLISECONDS = 360;
/** How long an agreeing (decoy) pair shows its calm "=" before it lets go. */
const CONSISTENT_MILLISECONDS = 420;
/** The two contradictions that must be linked before the discrepancy can be logged. */
const CORE_PAIRS = ['lot', 'custody'] as const;

/** Every record type that appears on both papers. `temp` and `bay` agree: they are honest decoys. */
type PairId = 'temp' | 'lot' | 'bay' | 'custody' | 'coldiron';
/** Only contradictions (and the optional Cold Iron link) are ever drawn and locked. */
type LinkPair = 'lot' | 'custody' | 'coldiron';
type ConsistentPair = 'temp' | 'bay';
type Side = 'receipt' | 'extract';

const CONSISTENT_PAIRS: ReadonlySet<PairId> = new Set<PairId>(['temp', 'bay']);
const isConsistentPair = (pair: PairId): pair is ConsistentPair => CONSISTENT_PAIRS.has(pair);

// Deterministic shuffle: the extract never lists its lines in the receipt's order, so every link is read, not guessed.
const RECEIPT_ROWS: readonly PairId[] = ['temp', 'lot', 'bay', 'custody'];
const RECEIPT_ROWS_COLD: readonly PairId[] = ['temp', 'lot', 'bay', 'custody', 'coldiron'];
const EXTRACT_ROWS: readonly PairId[] = ['custody', 'temp', 'bay', 'lot'];
const EXTRACT_ROWS_COLD: readonly PairId[] = ['custody', 'temp', 'coldiron', 'bay', 'lot'];

/** Where each link wears its badge along the curve, staggered so crossed links never stack their marks. */
const BADGE_T: Readonly<Record<LinkPair | ConsistentPair, number>> = {
  lot: 0.36,
  custody: 0.64,
  coldiron: 0.5,
  temp: 0.5,
  bay: 0.5,
};

type FeedbackKind = 'idle' | 'selecting' | 'linked' | 'consistent' | 'unrelated' | 'ready';

interface Selection {
  side: Side;
  pair: PairId;
}

interface Mismatch {
  receipt: PairId;
  extract: PairId;
}

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Link extends Segment {
  pair: LinkPair;
}

interface Agreement extends Segment {
  pair: ConsistentPair;
}

type FeedbackId = Extract<Level0DialogueLineId, `reconcile.feedback.${string}`>;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const coldIronVisible = (evidence: ColdIronState): boolean =>
  evidence === 'manifest_recognized' || evidence === 'manifest_copied';

const restingFeedback = (linked: readonly LinkPair[], showColdIron: boolean): FeedbackId => {
  const coreDone = CORE_PAIRS.every(core => linked.includes(core));
  if (coreDone) return showColdIron && !linked.includes('coldiron') ? 'reconcile.feedback.readyCold' : 'reconcile.feedback.ready';
  if (CORE_PAIRS.some(core => linked.includes(core))) return 'reconcile.feedback.one';
  if (linked.includes('coldiron')) return 'reconcile.feedback.cold';
  return 'reconcile.feedback.idle';
};

/** The cubic Bezier control points: horizontal tangents at both pins, so crossed links read as clean ink S-curves. */
const controls = ({ x1, y1, x2, y2 }: Segment) => {
  const pull = (x2 - x1) * 0.5;
  return { cx1: x1 + pull, cy1: y1, cx2: x2 - pull, cy2: y2 };
};

/** A gentle S-curve from the receipt pin to the extract pin; it starts and ends exactly on the pin centres. */
const linkPath = (segment: Segment): string => {
  const { x1, y1, x2, y2 } = segment;
  const { cx1, cy1, cx2, cy2 } = controls(segment);
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
};

/** A point on the same curve at parameter t, for the badge. */
const pointOnLink = (segment: Segment, t: number): { x: number; y: number } => {
  const { x1, y1, x2, y2 } = segment;
  const { cx1, cy1, cx2, cy2 } = controls(segment);
  const u = 1 - t;
  return {
    x: u * u * u * x1 + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t * t * t * x2,
    y: u * u * u * y1 + 3 * u * u * t * cy1 + 3 * u * t * t * cy2 + t * t * t * y2,
  };
};

const feedbackKindOf = (feedback: FeedbackId, ready: boolean): FeedbackKind => {
  switch (feedback) {
    case 'reconcile.feedback.selected':
      return 'selecting';
    case 'reconcile.feedback.mismatch':
    case 'reconcile.feedback.mismatchCold':
      return 'unrelated';
    case 'reconcile.feedback.consistent':
      return 'consistent';
    case 'reconcile.feedback.one':
      return 'linked';
    case 'reconcile.feedback.cold':
      return ready ? 'ready' : 'linked';
    case 'reconcile.feedback.ready':
    case 'reconcile.feedback.readyCold':
      return 'ready';
    default:
      return 'idle';
  }
};

// The phone's lines open with a micro-tag ([CHECK], [ЗВІРКА]); it is set in mono apart from the entry.
const LOG_TAG = /^(\[[^\]\s]{1,12}\])\s*/u;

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
// clinic's paper with the warehouse line that denies it. The extract lists its lines in its own
// order and two honest rows (temperature, bay) agree on both papers. Two links unlock the decision.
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
  const consistentTimerRef = useRef<number | null>(null);
  const [locking, setLocking] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [linked, setLinked] = useState<LinkPair[]>([]);
  const [mismatch, setMismatch] = useState<Mismatch | null>(null);
  const [consistent, setConsistent] = useState<ConsistentPair | null>(null);
  const [feedback, setFeedback] = useState<FeedbackId>('reconcile.feedback.idle');
  const [board, setBoard] = useState({ width: 0, height: 0 });
  const [links, setLinks] = useState<Link[]>([]);
  const [agreement, setAgreement] = useState<Agreement | null>(null);

  const showColdIron = coldIronVisible(coldIronEvidence);
  const coreLinked = CORE_PAIRS.filter(pair => linked.includes(pair)).length;
  const ready = coreLinked === CORE_PAIRS.length;
  const canExpose = ready && blockedReason === null && !locking;
  const receiptRows = showColdIron ? RECEIPT_ROWS_COLD : RECEIPT_ROWS;
  const extractRows = showColdIron ? EXTRACT_ROWS_COLD : EXTRACT_ROWS;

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
      if (consistentTimerRef.current !== null) window.clearTimeout(consistentTimerRef.current);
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
    const segment = (pair: PairId): Segment | null => {
      const from = centre(`receipt-${pair}`);
      const to = centre(`extract-${pair}`);
      return from && to ? { x1: from.x, y1: from.y, x2: to.x, y2: to.y } : null;
    };
    const next: Link[] = [];
    for (const pair of linked) {
      const drawn = segment(pair);
      if (drawn) next.push({ pair, ...drawn });
    }
    const agreed = consistent ? segment(consistent) : null;
    setBoard({ width: origin.width, height: origin.height });
    setLinks(next);
    setAgreement(consistent && agreed ? { pair: consistent, ...agreed } : null);
  }, [linked, consistent]);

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

  const clearConsistent = () => {
    if (consistentTimerRef.current !== null) window.clearTimeout(consistentTimerRef.current);
    consistentTimerRef.current = null;
    setConsistent(null);
  };

  const flagMismatch = (receipt: PairId, extract: PairId) => {
    if (mismatchTimerRef.current !== null) window.clearTimeout(mismatchTimerRef.current);
    clearConsistent();
    setMismatch({ receipt, extract });
    setFeedback(receipt === 'coldiron' || extract === 'coldiron' ? 'reconcile.feedback.mismatchCold' : 'reconcile.feedback.mismatch');
    mismatchTimerRef.current = window.setTimeout(() => {
      setMismatch(null);
      mismatchTimerRef.current = null;
    }, MISMATCH_MILLISECONDS);
  };

  // Two lines that agree are no lie: a calm "=" for a moment, nothing locked, both stay free to pick again.
  const flagConsistent = (pair: ConsistentPair) => {
    if (consistentTimerRef.current !== null) window.clearTimeout(consistentTimerRef.current);
    setConsistent(pair);
    setFeedback('reconcile.feedback.consistent');
    consistentTimerRef.current = window.setTimeout(() => {
      setConsistent(null);
      consistentTimerRef.current = null;
    }, CONSISTENT_MILLISECONDS);
  };

  const lockPair = (pair: LinkPair) => {
    clearConsistent();
    const next = [...linked, pair];
    setLinked(next);
    playLevel0Sample('latch-tick', 0.22);
    const coreDone = CORE_PAIRS.every(core => next.includes(core));
    if (pair === 'coldiron') setFeedback('reconcile.feedback.cold');
    else if (!coreDone) setFeedback('reconcile.feedback.one');
    else setFeedback(showColdIron && !next.includes('coldiron') ? 'reconcile.feedback.readyCold' : 'reconcile.feedback.ready');
  };

  const pick = (side: Side, pair: PairId) => {
    if (locking || (!isConsistentPair(pair) && linked.includes(pair))) return;
    if (!selection || selection.side === side) {
      const same = selection?.side === side && selection.pair === pair;
      setSelection(same ? null : { side, pair });
      setFeedback(same ? restingFeedback(linked, showColdIron) : 'reconcile.feedback.selected');
      return;
    }
    setSelection(null);
    if (selection.pair === pair) {
      if (isConsistentPair(pair)) flagConsistent(pair);
      else lockPair(pair);
      return;
    }
    const receipt = side === 'receipt' ? pair : selection.pair;
    const extract = side === 'extract' ? pair : selection.pair;
    flagMismatch(receipt, extract);
  };

  const expose = () => {
    if (!canExpose) return;
    setSelection(null);
    clearConsistent();
    setLocking(true);
    playLevel0Sample('paper-stamp', 0.48);
    lockTimerRef.current = window.setTimeout(onExpose, prefersReducedMotion() ? 0 : LOCK_IN_MILLISECONDS);
  };

  const setPin = (key: string) => (element: HTMLSpanElement | null) => {
    if (element) pinRefs.current.set(key, element);
    else pinRefs.current.delete(key);
  };

  const field = (side: Side, pair: PairId, children: ReactNode) => {
    const isLinked = !isConsistentPair(pair) && linked.includes(pair);
    const isSelected = selection?.side === side && selection.pair === pair;
    const isMismatch = mismatch?.[side] === pair;
    const isConsistent = consistent === pair;
    return (
      <button
        key={pair}
        type="button"
        className={`level0-reconcile__field level0-reconcile__field--${pair}`}
        data-testid={`reconcile-field-${side}-${pair}`}
        data-selected={isSelected ? 'true' : undefined}
        data-linked={isLinked ? 'true' : undefined}
        data-mismatch={isMismatch ? 'true' : undefined}
        data-consistent={isConsistent ? 'true' : undefined}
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

  // What each record type says on each paper. The rows are laid out in each paper's own (shuffled) order below.
  const receiptContent: Record<PairId, ReactNode> = {
    temp: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.receipt.temp')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.receipt.tempSub')}</span>
      </>
    ),
    lot: (
      <>
        <span className="level0-reconcile__lot" data-testid="reconciliation-lot-receipt">{say('reconcile.receipt.lot')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.receipt.seal')}</span>
      </>
    ),
    bay: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.receipt.bay')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.receipt.baySub')}</span>
      </>
    ),
    custody: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.receipt.custody')}</span>
        <span className="level0-reconcile__sub level0-reconcile__sub--sign">{say('reconcile.receipt.sign')}</span>
      </>
    ),
    coldiron: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.receipt.coldiron')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.receipt.coldironSub')}</span>
      </>
    ),
  };
  const extractContent: Record<PairId, ReactNode> = {
    custody: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.extract.custody')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.extract.query')}</span>
      </>
    ),
    temp: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.extract.temp')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.extract.tempSub')}</span>
      </>
    ),
    coldiron: (
      <>
        <span className="level0-reconcile__primary" data-testid="reconciliation-manifest">{manifestLine}</span>
        <span className="level0-reconcile__sub">{say('reconcile.extract.coldironSub')}</span>
      </>
    ),
    bay: (
      <>
        <span className="level0-reconcile__primary">{say('reconcile.extract.bay')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.extract.baySub')}</span>
      </>
    ),
    lot: (
      <>
        <span className="level0-reconcile__lot" data-testid="reconciliation-lot-extract">{say('reconcile.extract.lot')}</span>
        <span className="level0-reconcile__sub">{say('reconcile.extract.lotSub')}</span>
      </>
    ),
  };

  const feedbackText = say(feedback);
  const feedbackTag = LOG_TAG.exec(feedbackText);
  const agreementMark = agreement ? pointOnLink(agreement, BADGE_T[agreement.pair]) : null;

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

        <p
          className="level0-reconcile__feedback"
          data-testid="reconciliation-feedback"
          data-feedback-kind={feedbackKindOf(feedback, ready)}
          aria-live="polite"
        >
          <span className="level0-reconcile__speaker">{say('reconcile.george')}</span>
          <span className="level0-reconcile__entry">
            {feedbackTag ? <b className="level0-reconcile__tag">{feedbackTag[1]}</b> : null}
            {feedbackTag ? ' ' : null}
            {feedbackTag ? feedbackText.slice(feedbackTag[0].length) : feedbackText}
          </span>
        </p>

        <div
          ref={boardRef}
          className="level0-reconcile__board"
          data-coldiron={showColdIron ? 'true' : undefined}
        >
          <article className="level0-reconcile__card level0-reconcile__card--receipt">
            <p className="level0-reconcile__kicker">{say('reconcile.receipt.kicker')}</p>
            {receiptRows.map(pair => field('receipt', pair, receiptContent[pair]))}
          </article>

          <div className="level0-reconcile__gutter" aria-hidden="true" />

          <article className="level0-reconcile__card level0-reconcile__card--extract">
            <p className="level0-reconcile__kicker">{say('reconcile.extract.kicker')}</p>
            {extractRows.map(pair => field('extract', pair, extractContent[pair]))}
          </article>

          <svg
            className="level0-reconcile__svg"
            width={board.width}
            height={board.height}
            viewBox={`0 0 ${Math.max(board.width, 1)} ${Math.max(board.height, 1)}`}
            aria-hidden="true"
          >
            {agreement && agreementMark ? (
              <g key={`agree-${agreement.pair}`} className="level0-reconcile__agree" data-testid={`reconcile-agree-${agreement.pair}`}>
                <path className="level0-reconcile__agree-line" d={linkPath(agreement)} />
                <circle className="level0-reconcile__badge" cx={agreementMark.x} cy={agreementMark.y} r={9} />
                <text
                  className="level0-reconcile__badge-mark"
                  x={agreementMark.x}
                  y={agreementMark.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  =
                </text>
              </g>
            ) : null}
            {links.map(link => {
              const bonus = link.pair === 'coldiron';
              const mark = pointOnLink(link, BADGE_T[link.pair]);
              return (
                <g
                  key={link.pair}
                  className={`level0-reconcile__link${bonus ? ' level0-reconcile__link--bonus' : ''}`}
                  data-testid={`reconcile-link-${link.pair}`}
                >
                  <path className="level0-reconcile__line" d={linkPath(link)} pathLength={1} />
                  <circle className="level0-reconcile__badge" cx={mark.x} cy={mark.y} r={10} />
                  <text className="level0-reconcile__badge-mark" x={mark.x} y={mark.y} textAnchor="middle" dominantBaseline="central">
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

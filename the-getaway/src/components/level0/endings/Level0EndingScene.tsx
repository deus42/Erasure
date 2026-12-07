import { useCallback, useEffect, useRef, useState } from 'react';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { LEVEL0_DIALOGUE_PORTRAITS } from '../../../game/level0/episode/dialogueView';
import {
  level0EveningSummary,
  level0GeorgeEndingVariant,
  level0WitnessBridgeKey,
  type Level0Ending,
} from '../../../game/level0/episode/endings';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import { HidzuIncidentReport } from '../HidzuIncidentReport';
import { formatLevel0EveningSummary, hhmm } from './eveningSummary';
import './Level0EndingScene.css';

export interface Level0EndingSceneProps {
  run: Level0RunState;
  ending: Level0Ending;
  ukrainian: boolean;
  /** Departure time of the restart point, or null when there is none (V2c menu). */
  departureTime: string | null;
  onRestart: () => void;
  onNewGame: () => void;
  onMenu: () => void;
  onEndDemo: () => void;
  onStay: () => void;
}

interface EndingButton {
  id: string;
  label: string;
  key?: string;
  primary?: boolean;
  quiet?: boolean;
  onClick: () => void;
}

// Block 1, V5 (GDR-MIS-012, GDR-FAIL-002): the evening ends as a scene — a strip
// with the time, one line from the narrator or a person, George's cause, the closing
// line of the Untagged concept (§6), Ban's fate and two buttons.
const Level0EndingScene = ({
  run, ending, ukrainian, departureTime, onRestart, onNewGame, onMenu, onEndDemo, onStay,
}: Level0EndingSceneProps) => {
  const say = useCallback((id: Level0DialogueLineId) => dialogueLine(id, ukrainian), [ukrainian]);
  const [reportOpen, setReportOpen] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const failure = ending.id === 'midnight' || ending.id === 'capture' || ending.id === 'breakdown';

  const restart: EndingButton = departureTime !== null
    ? { id: 'restart', label: `${say('ending.button.restart')} · ${departureTime}`, primary: true, onClick: onRestart }
    : { id: 'newgame', label: say('ending.button.newgame'), primary: true, onClick: onNewGame };
  const buttons: EndingButton[] = ending.id === 'success'
    ? [{ id: 'end', label: say('ending.button.end'), primary: true, onClick: onEndDemo }, { id: 'stay', label: say('ending.button.stay'), onClick: onStay }]
    : ending.id === 'bittersweet'
      ? [restart, { id: 'end', label: say('ending.button.end'), onClick: onEndDemo }]
      : [restart, { id: 'menu', label: say('ending.button.menu'), onClick: onMenu }];
  const keyed = buttons.map((button, index) => ({ ...button, key: String(index + 1) }));
  const report: EndingButton | null = ending.id === 'capture' && run.hidzuEpisode
    ? { id: 'report', label: say('ending.capture.report'), quiet: true, onClick: () => setReportOpen(true) }
    : null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (reportOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopImmediatePropagation();
          setReportOpen(false);
        }
        return;
      }
      // Digit codes keep 1 and 2 working on the Ukrainian layout too.
      const button = keyed.find((candidate) => candidate.key === event.key || event.code === `Digit${candidate.key}`);
      if (button) {
        event.preventDefault();
        event.stopImmediatePropagation();
        button.onClick();
        return;
      }
      // Success is a held conversation node: Esc must not dismiss it without a choice.
      if (event.key === 'Escape' && !failure) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [failure, keyed, reportOpen]);

  useEffect(() => {
    cardRef.current?.querySelector<HTMLButtonElement>('.level0-ending__btn')?.focus();
  }, [reportOpen]);

  const title = say(`ending.${ending.id}.title`);
  const time = hhmm(ending.minute);
  const person = ending.id === 'capture'
    ? { portrait: LEVEL0_DIALOGUE_PORTRAITS.interception, name: say('name.interception'), gesture: say('ending.capture.gesture'), line: say('ending.capture.say') }
    : ending.id === 'bittersweet'
      ? { portrait: LEVEL0_DIALOGUE_PORTRAITS.lira, name: say('name.lira'), gesture: say('ending.bittersweet.gesture'), line: say('ending.bittersweet.say') }
      : null;
  const narrator = ending.id === 'midnight' ? say('ending.midnight.narrator') : ending.id === 'breakdown' ? say('ending.breakdown.narrator') : null;
  const george = say(
    ending.id === 'midnight' ? (ending.variant === 'not_returned' ? 'ending.midnight.george.hands' : 'ending.midnight.george.locker')
      : ending.id === 'capture' ? (ending.variant === 'second_breakaway' ? 'ending.capture.george.second' : 'ending.capture.george.other')
        : ending.id === 'success' || ending.id === 'bittersweet'
          // George reads how the evening went: a trace on Ban, a chase, or clean work.
          ? `ending.${ending.id}.george.${level0GeorgeEndingVariant(run)}`
          : `ending.${ending.id}.george`,
  );
  // The phone's closing entry opens with a micro-tag ([LOG], [КАМ]); it is set in mono apart from the line.
  const georgeTag = /^(\[[^\]\s]{1,12}\])\s*/u.exec(george);
  const witness = ending.id === 'success' || ending.id === 'bittersweet'
    ? say(`ending.witness.${level0WitnessBridgeKey(run)}`)
    : null;
  const summary = ending.id === 'bittersweet' || ending.id === 'success' ? formatLevel0EveningSummary(run, ukrainian) : null;

  return (
    <div className="level0-ending-layer" data-testid="level0-ending" data-ending={ending.id} data-variant={'variant' in ending ? ending.variant : undefined}>
      <header className="level0-ending__strip" data-tone={failure ? 'danger' : 'calm'}>
        <span className="level0-ending__time">{time}</span>
        <span className="level0-ending__title" id="level0-ending-title">{title}</span>
      </header>

      <section ref={cardRef} className="level0-ending" role="dialog" aria-modal="true" aria-labelledby="level0-ending-title">
        {person ? (
          <div className="level0-ending__person">
            <div className="level0-ending__who">
              <img className="level0-ending__portrait" src={person.portrait} alt="" />
              <span className="level0-ending__name">{person.name}</span>
            </div>
            <div className="level0-ending__speech">
              <p className="level0-ending__gesture">{person.gesture}</p>
              <p className="level0-ending__say">{person.line}</p>
            </div>
          </div>
        ) : null}
        {narrator ? <p className="level0-ending__narrator" data-testid="level0-ending-narrator">{narrator}</p> : null}

        <div className="level0-ending__george" data-testid="level0-ending-george">
          <img className="level0-ending__orb" src={LEVEL0_DIALOGUE_PORTRAITS.george} alt="" />
          <div>
            <span className="level0-ending__george-name">{say('name.george')}</span>
            <p>
              {georgeTag ? <b className="level0-ending__tag">{georgeTag[1]}</b> : null}
              {georgeTag ? ' ' : null}
              {georgeTag ? george.slice(georgeTag[0].length) : george}
            </p>
          </div>
        </div>

        <p className="level0-ending__line" data-testid="level0-ending-line">{say(`ending.${ending.id}.line`)}</p>
        <p className="level0-ending__ban" data-testid="level0-ending-ban">{say(level0EveningSummary(run).banLine)}</p>
        {witness ? <p className="level0-ending__witness" data-testid="level0-ending-witness">{witness}</p> : null}
        {summary ? <p className="level0-ending__summary" data-testid="level0-ending-summary">{summary}</p> : null}

        <div className="level0-ending__actions">
          {keyed.map((button) => (
            <button
              key={button.id}
              type="button"
              className={`level0-ending__btn${button.primary ? ' is-primary' : ''}`}
              data-testid={`level0-ending-${button.id}`}
              onClick={button.onClick}
            >
              <span className="level0-ending__key" aria-hidden="true">{button.key}</span>
              {button.label}
            </button>
          ))}
          {report ? (
            <button type="button" className="level0-ending__btn is-quiet" data-testid="level0-ending-report" onClick={report.onClick}>
              {report.label}
            </button>
          ) : null}
        </div>
      </section>

      {reportOpen && run.hidzuEpisode ? <div className="level0-ending__report-dim" aria-hidden="true" onClick={() => setReportOpen(false)} /> : null}
      {reportOpen && run.hidzuEpisode ? (
        <section className="level0-ending__report" role="dialog" aria-modal="true" aria-label={say('ending.capture.report')} data-testid="level0-ending-report-card">
          <span className="level0-ending__report-title">{say('ending.capture.report')}</span>
          <HidzuIncidentReport episode={run.hidzuEpisode} ukrainian={ukrainian} />
          <span className="level0-ending__report-hint">Esc</span>
        </section>
      ) : null}
    </div>
  );
};

export default Level0EndingScene;

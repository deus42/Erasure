import { fireEvent, render, screen } from '@testing-library/react';
import Level0EndingScene from '../Level0EndingScene';
import { formatLevel0EveningSummary } from '../eveningSummary';
import { applyClockResult, createInitialLevel0RunState, departLevel0Operation } from '../../../../game/level0/runtime/safehouse';
import { jumpWorldClockMinutes } from '../../../../game/level0/runtime/worldClock';
import type { Level0RunState } from '../../../../game/level0/runtime/types';
import { chooseOperation, createHidzuOperation, setOperationNode, syncOperation } from '../../../../game/level0/episode/hidzuOperation';
import { level0EndingOf, type Level0Ending } from '../../../../game/level0/episode/endings';

const at = (run: Level0RunState, minute: number): Level0RunState =>
  applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
const departed = (): Level0RunState => {
  let run = chooseOperation(syncOperation(createInitialLevel0RunState('ending-scene', 'cover.neighbor'), createHidzuOperation()), 'begin');
  run = chooseOperation(setOperationNode(run, 'lira'), 'accept');
  run = setOperationNode(chooseOperation(setOperationNode(run, 'naila'), 'consult'), null);
  const result = departLevel0Operation(at(run, 20 * 60 + 40), run.player.position);
  result.run.hidzuEpisode!.operation!.departed = true;
  return result.run;
};
const handedOver = (): Level0RunState => {
  const run = departed();
  run.hidzuEpisode!.operation!.medkits = true;
  run.hidzuEpisode!.phase = 'return';
  run.mission = 'L0_MEDKITS_SECURED';
  return setOperationNode(chooseOperation(setOperationNode(run, 'lira'), 'handoff'), null);
};
const handlers = () => ({ onRestart: jest.fn(), onNewGame: jest.fn(), onMenu: jest.fn(), onEndDemo: jest.fn(), onStay: jest.fn() });
const show = (run: Level0RunState, ukrainian = false, departureTime: string | null = '20:40') => {
  const props = handlers();
  const ending = level0EndingOf(run) as Level0Ending;
  render(<Level0EndingScene run={run} ending={ending} ukrainian={ukrainian} departureTime={departureTime} {...props} />);
  return props;
};

describe('Level0EndingScene (V5)', () => {
  it('plays midnight as a scene: strip, narrator, George’s cause and restart from departure', () => {
    const props = show(at(departed(), 1440));
    expect(screen.getByTestId('level0-ending')).toHaveAttribute('data-ending', 'midnight');
    expect(screen.getByRole('dialog', { name: 'Reconciliation complete' })).toBeInTheDocument();
    expect(screen.getByText('24:00')).toBeInTheDocument();
    expect(screen.getByText('照合完了')).toBeInTheDocument();
    expect(screen.getByTestId('level0-ending-narrator')).toHaveTextContent('The last bus doesn’t wait for anyone.');
    expect(screen.getByTestId('level0-ending-george')).toHaveTextContent('before the medkits left the locker');
    expect(screen.queryByTestId('level0-ending-summary')).toBeNull();
    expect(screen.getByTestId('level0-ending-restart')).toHaveTextContent('Restart from departure · 20:40');
    expect(document.body).not.toHaveTextContent(/OPERATION FAILED|Source:/);
    fireEvent.keyDown(window, { key: '1' });
    expect(props.onRestart).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('level0-ending-menu'));
    expect(props.onMenu).toHaveBeenCalledTimes(1);
  });

  it('offers New game when there is no departure to return to', () => {
    const props = show(at(departed(), 1440), false, null);
    fireEvent.click(screen.getByTestId('level0-ending-newgame'));
    expect(props.onNewGame).toHaveBeenCalledTimes(1);
  });

  it('shows the capture with the officer, then “What they saw” on its own card that Esc closes', () => {
    const run = setOperationNode(at(departed(), 22 * 60 + 10), 'interception');
    run.hidzuEpisode!.operation!.events.push({ id: 'interception.escape', minute: 1325, detail: '' });
    show(chooseOperation(run, 'escape'), true);
    expect(screen.getByTestId('level0-ending')).toHaveAttribute('data-variant', 'second_breakaway');
    expect(screen.getByText('«Дякуємо, що вас можна перевірити.»')).toBeInTheDocument();
    expect(screen.getByTestId('level0-ending-george')).toHaveTextContent('Другому ривку не було куди вести');
    expect(screen.queryByTestId('hidzu-incident-report')).toBeNull();
    fireEvent.click(screen.getByTestId('level0-ending-report'));
    expect(screen.getByTestId('hidzu-incident-report')).toBeInTheDocument();
    const shell = jest.fn();
    window.addEventListener('keydown', shell);
    fireEvent.keyDown(window, { key: 'Escape' });
    window.removeEventListener('keydown', shell);
    expect(shell).not.toHaveBeenCalled();
    expect(screen.queryByTestId('hidzu-incident-report')).toBeNull();
  });

  it('keeps the bittersweet ending out of failure red and ends the demo from it', () => {
    const props = show(at(handedOver(), 1440));
    expect(screen.getByTestId('level0-ending')).toHaveAttribute('data-ending', 'bittersweet');
    expect(document.querySelector('.level0-ending__strip')).toHaveAttribute('data-tone', 'calm');
    expect(screen.getByText('“The medicine made it. You didn’t. Around here that counts as a good night.”')).toBeInTheDocument();
    expect(screen.getByTestId('level0-ending-summary')).toHaveTextContent('24:00 · Naila · peak: Calm');
    fireEvent.keyDown(window, { key: '2' });
    expect(props.onEndDemo).toHaveBeenCalledTimes(1);
  });

  it('ends a validated evening with George, a one-line summary, End demo and Stay; Esc does not dismiss it', () => {
    const run = at(handedOver(), 23 * 60 + 12);
    run.hidzuEpisode!.position = { ...run.player.position };
    run.hidzuEpisode!.operation!.route = 'service';
    run.hidzuEpisode!.operation!.interceptions = 2;
    run.hidzuEpisode!.operation!.evidence = 'manifest_copied';
    const props = show(chooseOperation(setOperationNode(run, 'safehouse'), 'validate'), true);
    expect(screen.getByText('Ліки в клініці. Ви — на маршруті.')).toBeInTheDocument();
    expect(screen.getByTestId('level0-ending-summary')).toHaveTextContent(
      '23:12 · 48 хв у запасі · службовий бік · Найла · пік: Спокій · 2 перехоплення · копія Cold Iron',
    );
    const shell = jest.fn();
    window.addEventListener('keydown', shell);
    fireEvent.keyDown(window, { key: 'Escape' });
    window.removeEventListener('keydown', shell);
    expect(shell).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: '2' });
    expect(props.onStay).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: '1' });
    expect(props.onEndDemo).toHaveBeenCalledTimes(1);
  });

  it('counts Ukrainian interceptions with the right word', () => {
    const run = at(handedOver(), 1440);
    run.hidzuEpisode!.operation!.interceptions = 5;
    expect(formatLevel0EveningSummary(run, true)).toContain('5 перехоплень');
    run.hidzuEpisode!.operation!.interceptions = 1;
    expect(formatLevel0EveningSummary(run, false)).toMatch(/· 1 interception$/);
  });
});

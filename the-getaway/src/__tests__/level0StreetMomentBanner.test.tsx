import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { Provider, useSelector } from 'react-redux';
import Level0StreetMomentBanner from '../components/level0/Level0StreetMomentBanner';
import { useEveningCrossings } from '../components/level0/hud/useEveningCrossings';
import { LEVEL0_LAYOUT_CONTRACT } from '../content/levels/level0/layoutContract';
import { createTestLevel0RunState } from '../game/level0/testing/createTestLevel0RunState';
import { createWorldClockState } from '../game/level0/runtime/worldClock';
import { departLevel0Operation } from '../game/level0/runtime/safehouse';
import { resetGame, store, type RootState } from '../store';
import {
  advanceLevel0Clock,
  hydrateLevel0Run,
  restartAttempt,
} from '../store/level0RuntimeSlice';
import { setLocale } from '../store/settingsSlice';
import { playLevel0FeedbackCue } from '../game/feedback/audioCues';

jest.mock('../game/feedback/audioCues', () => ({
  getLevel0AudioContext: jest.fn(() => null),
  playLevel0FeedbackCue: jest.fn(),
  primeLevel0AudioCues: jest.fn(),
}));

// The shell owns crossing detection; this harness closes each stage moment at
// once so the PA that follows it can be observed.
const Harness = () => {
  const run = useSelector((state: RootState) => state.level0Runtime?.run ?? null);
  const { activeMoment, completeMoment } = useEveningCrossings(run, false);
  useEffect(() => {
    if (activeMoment) completeMoment();
  }, [activeMoment, completeMoment]);
  return run ? <Level0StreetMomentBanner run={run} /> : null;
};

const renderBanner = () => render(
  <Provider store={store}>
    <Harness />
  </Provider>
);

describe('Level 0 street-moment presentation queue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    store.dispatch(resetGame());
    store.dispatch(setLocale('en'));
  });

  afterEach(() => {
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });

  it('announces only the latest PA of a large jump, after its stage moments', () => {
    const run = createTestLevel0RunState('street-queue');
    run.worldClock = createWorldClockState(20 * 60 + 55);
    store.dispatch(hydrateLevel0Run(run));
    renderBanner();

    act(() => {
      store.dispatch(advanceLevel0Clock({ realDeltaMilliseconds: 312_000 }));
    });

    const announcement = () => screen.getByTestId('level0-street-announcement');
    expect(announcement()).toHaveAttribute('data-pa-minute', String(23 * 60 + 30));
    expect(announcement()).toHaveTextContent(
      'The final service is departing. Route reconciliation at midnight.'
    );

    act(() => jest.advanceTimersByTime(6_000));
    expect(screen.queryByTestId('level0-street-announcement')).not.toBeInTheDocument();
    expect(playLevel0FeedbackCue).toHaveBeenCalledTimes(1);
    expect(playLevel0FeedbackCue).toHaveBeenLastCalledWith('last-train');
  });

  it('does not replay persisted street history after hydration', () => {
    const run = createTestLevel0RunState('street-hydration');
    run.worldClock = createWorldClockState(23 * 60 + 45);
    store.dispatch(hydrateLevel0Run(run));

    renderBanner();

    expect(screen.queryByTestId('level0-street-announcement')).not.toBeInTheDocument();
    expect(playLevel0FeedbackCue).not.toHaveBeenCalled();
  });

  it('announces a boundary again after Restart Attempt restores an earlier clock', () => {
    const run = createTestLevel0RunState('street-restart');
    run.mission = 'L0_PREPARATION';
    run.worldClock = createWorldClockState(20 * 60 + 55);
    const departureAnchor = LEVEL0_LAYOUT_CONTRACT.anchors.find(
      (anchor) => anchor.id === 'safehouse.departure'
    );
    if (!departureAnchor) throw new Error('Expected the safehouse departure anchor');
    const departure = departLevel0Operation(run, departureAnchor.position);
    if (!departure.baseline) throw new Error('Expected an operation-attempt baseline');
    store.dispatch(hydrateLevel0Run(departure.run));
    renderBanner();

    act(() => {
      store.dispatch(advanceLevel0Clock({ realDeltaMilliseconds: 10_000 }));
    });
    expect(screen.getByTestId('level0-street-announcement')).toHaveAttribute(
      'data-pa-minute',
      String(21 * 60)
    );
    act(() => jest.advanceTimersByTime(6_000));

    act(() => {
      store.dispatch(restartAttempt(departure.baseline!));
    });
    act(() => {
      store.dispatch(advanceLevel0Clock({ realDeltaMilliseconds: 10_000 }));
    });

    expect(screen.getByTestId('level0-street-announcement')).toHaveAttribute(
      'data-pa-minute',
      String(21 * 60)
    );
    expect(playLevel0FeedbackCue).toHaveBeenCalledTimes(2);
  });
});

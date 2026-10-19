import { act, render, screen } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { LEVEL0_SILENT_CLOCK_JUMP_EVENT } from '../../../../game/level0/city/streetMoments';
import { createWorldClockState } from '../../../../game/level0/runtime/worldClock';
import { createTestLevel0RunState } from '../../../../game/level0/testing/createTestLevel0RunState';
import { resetGame, store, type RootState } from '../../../../store';
import {
  advanceLevel0Clock,
  hydrateLevel0Run,
  level0DevClockJumped,
} from '../../../../store/level0RuntimeSlice';
import { subscribeLevel0PaAnnouncements, useEveningCrossings } from '../useEveningCrossings';

const Probe = ({ blocked }: { blocked: boolean }) => {
  const run = useSelector((state: RootState) => state.level0Runtime?.run ?? null);
  const { activeMoment, completeMoment, georgeLine } = useEveningCrossings(run, blocked);
  return (
    <div>
      <span data-testid="moment">{activeMoment?.id ?? 'none'}</span>
      <span data-testid="george">{georgeLine?.text.en ?? 'none'}</span>
      <button type="button" onClick={completeMoment}>done</button>
    </div>
  );
};

const renderProbe = (blocked: boolean) => render(
  <Provider store={store}>
    <Probe blocked={blocked} />
  </Provider>
);

const startAt = (minute: number) => {
  const run = createTestLevel0RunState('evening-crossings');
  run.worldClock = createWorldClockState(minute);
  store.dispatch(hydrateLevel0Run(run));
};

describe('useEveningCrossings (V2a)', () => {
  let heard: number[];
  let unsubscribe: () => void;

  beforeEach(() => {
    store.dispatch(resetGame());
    heard = [];
    unsubscribe = subscribeLevel0PaAnnouncements((announcement) => heard.push(announcement.minute));
  });

  afterEach(() => unsubscribe());

  it('holds a moment while an overlay blocks it, then plays it before its PA and George line', () => {
    startAt(20 * 60 + 59);
    const view = renderProbe(true);
    act(() => {
      store.dispatch(advanceLevel0Clock({ realDeltaMilliseconds: 2_000 }));
    });
    expect(screen.getByTestId('moment')).toHaveTextContent('none');
    expect(heard).toEqual([]);

    view.rerender(
      <Provider store={store}>
        <Probe blocked={false} />
      </Provider>
    );
    expect(screen.getByTestId('moment')).toHaveTextContent('stage.2100');
    expect(heard).toEqual([]);

    act(() => screen.getByText('done').click());
    expect(screen.getByTestId('moment')).toHaveTextContent('none');
    expect(heard).toEqual([21 * 60]);
    expect(screen.getByTestId('george')).toHaveTextContent(
      "The gate takes deliveries until ten. Without {courier}'s protocol, it takes nothing from us."
    );
  });

  it('treats a development clock jump as silent', () => {
    startAt(18 * 60 + 30);
    renderProbe(false);
    act(() => {
      window.dispatchEvent(new CustomEvent(LEVEL0_SILENT_CLOCK_JUMP_EVENT, { detail: { minute: 21 * 60 + 49 } }));
      store.dispatch(level0DevClockJumped({ minutes: 21 * 60 + 49 - (18 * 60 + 30) }));
    });
    expect(screen.getByTestId('moment')).toHaveTextContent('none');
    expect(heard).toEqual([]);

    act(() => {
      store.dispatch(advanceLevel0Clock({ realDeltaMilliseconds: 2_000 }));
    });
    expect(heard).toEqual([21 * 60 + 50]);
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import Level0ParanoiaPanel from '../Level0ParanoiaPanel';
import Level0StageMoment, {
  STAGE_MOMENT_AUTO_CLOSE_MS,
  STAGE_MOMENT_EXIT_MS,
  STAGE_MOMENT_INPUT_MS,
} from '../Level0StageMoment';
import Level0TimeBar from '../Level0TimeBar';
import { crossedSince } from '../../../../game/level0/city/streetMoments';

const at = (hhmm: string): number => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

const unobserved = { level: 'clear' as const, directlyObserved: false };

describe('Level0TimeBar (V2a)', () => {
  it.each([
    ['18:30', false, 'Deliveries in', '150 min', 'evening', false, false],
    ['21:50', false, 'Curfew in', '10 min', 'deliveries', true, false],
    ['22:00', false, 'Last train in', '90 min', 'curfew', false, false],
    ['23:45', false, 'Route closes in', '15 min', 'last-train', false, true],
    ['18:30', true, 'Доставки через', '150 хв', 'evening', false, false],
    ['21:50', true, 'Комендантська через', '10 хв', 'deliveries', true, false],
    ['22:00', true, 'Потяг через', '90 хв', 'curfew', false, false],
    ['23:45', true, 'Звірка через', '15 хв', 'last-train', false, true],
  ])('at %s (uk=%s) counts down "%s %s"', (time, ukrainian, label, value, stage, pulse, final) => {
    render(<Level0TimeBar minute={at(time)} surveillance={unobserved} ukrainian={ukrainian} />);
    expect(screen.getByTestId('level0-clock')).toHaveTextContent(time);
    const countdown = screen.getByTestId('level0-countdown');
    expect(countdown).toHaveTextContent(`${label}${value}`);
    expect(countdown.classList.contains('is-pulse')).toBe(pulse);
    expect(countdown.classList.contains('is-final')).toBe(final);
    const current = document.querySelector('.level0-timebar__segment.is-current');
    expect(current).toHaveAttribute('data-stage', stage);
  });

  it('marks past, current and future stages with the short labels', () => {
    render(<Level0TimeBar minute={at('22:10')} surveillance={unobserved} ukrainian={false} />);
    const segments = [...document.querySelectorAll('.level0-timebar__segment')];
    expect(segments.map((segment) => segment.textContent)).toEqual(['Evening', 'Deliveries', 'Curfew', 'Last train']);
    expect(segments.map((segment) => segment.className.replace('level0-timebar__segment ', ''))).toEqual([
      'is-past', 'is-past', 'is-current', 'is-future',
    ]);
  });

  it.each([
    [{ level: 'clear' as const, directlyObserved: false }, 'Unobserved', 'Не помічено'],
    [{ level: 'clear' as const, directlyObserved: true }, 'Watched', 'Під наглядом'],
    [{ level: 'suspicious' as const, directlyObserved: true }, 'Suspicious', 'Підозра'],
    [{ level: 'pursuit' as const, directlyObserved: true }, 'Pursuit', 'Погоня'],
  ])('names observation %j', (surveillance, english, ukrainianText) => {
    const view = render(<Level0TimeBar minute={at('20:00')} surveillance={surveillance} ukrainian={false} />);
    expect(view.container.querySelector('.level0-timebar__observation')).toHaveTextContent(english);
    view.rerender(<Level0TimeBar minute={at('20:00')} surveillance={surveillance} ukrainian />);
    expect(view.container.querySelector('.level0-timebar__observation')).toHaveTextContent(ukrainianText);
  });
});

describe('Level0ParanoiaPanel (V2a)', () => {
  it('shows the tier, the next threshold and an exact slider, never the number', () => {
    render(<Level0ParanoiaPanel paranoia={34} tier="calm" pursuit={false} ukrainian={false} />);
    const panel = screen.getByTestId('level0-paranoia-panel');
    expect(panel).toHaveTextContent('ParanoiaCalmUneasy at 40');
    expect(panel.textContent).not.toMatch(/34/);
    const meter = screen.getByTestId('level0-paranoia-slider-hud');
    expect(meter).toHaveAttribute('role', 'meter');
    expect(meter).toHaveAttribute('aria-valuenow', '34');
    expect(meter.style.getPropertyValue('--paranoia-position')).toBe('34%');
  });

  it.each([
    ['uneasy', 55, 'Тривога', 'Похитнутий стан з 70'],
    ['shaken', 75, 'Похитнутий стан', 'На межі з 90'],
    ['breaking', 95, 'На межі', 'Зрив на 100'],
  ] as const)('names %s in Ukrainian with its next threshold', (tier, paranoia, name, hint) => {
    render(<Level0ParanoiaPanel paranoia={paranoia} tier={tier} pursuit ukrainian />);
    const panel = screen.getByTestId('level0-paranoia-panel');
    expect(panel).toHaveTextContent(`Параноя${name}${hint}`);
    expect(panel).toHaveClass('is-pursuit');
  });
});

describe('Level0StageMoment (V2a)', () => {
  const [curfew] = crossedSince(at('21:59'), at('22:00'), {
    courierPassed: false,
    nailaPassed: true,
    insideSafehouse: false,
  }).moments;

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the time, name, Japanese line and toned chips', () => {
    render(<Level0StageMoment moment={curfew} ukrainian={false} onClosed={jest.fn()} />);
    const moment = screen.getByTestId('level0-stage-moment');
    expect(moment).toHaveTextContent('22:00Curfew夜間外出制限のお知らせ');
    expect([...moment.querySelectorAll('.level0-stage-moment__chips span')].map((chip) => [chip.textContent, chip.className])).toEqual([
      ['Café closes', 'is-plain'],
      ['Public gate closed', 'is-plain'],
      ['Service door opens', 'is-blue'],
      ['Needle drone on patrol', 'is-red'],
      ['Outside now: +5 Paranoia', 'is-blue'],
    ]);
  });

  it('swallows keys for 2.5 s, then closes on any key and reports after the exit', () => {
    const onClosed = jest.fn();
    const sceneKey = jest.fn();
    window.addEventListener('keydown', sceneKey);
    render(<Level0StageMoment moment={curfew} ukrainian onClosed={onClosed} />);

    act(() => jest.advanceTimersByTime(1_000));
    fireEvent.keyDown(document.body, { key: 'e' });
    expect(sceneKey).not.toHaveBeenCalled();
    expect(screen.getByTestId('level0-stage-moment')).not.toHaveClass('is-leaving');

    act(() => jest.advanceTimersByTime(STAGE_MOMENT_INPUT_MS - 1_000));
    expect(screen.getByTestId('level0-stage-moment')).toHaveClass('is-ready');
    expect(screen.getByTestId('level0-stage-moment-hint')).toHaveTextContent('Будь-яка клавіша — далі');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(sceneKey).not.toHaveBeenCalled();
    expect(screen.getByTestId('level0-stage-moment')).toHaveClass('is-leaving');
    expect(onClosed).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(STAGE_MOMENT_EXIT_MS));
    expect(onClosed).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', sceneKey);
  });

  it('closes by itself after 6 s without input', () => {
    const onClosed = jest.fn();
    render(<Level0StageMoment moment={curfew} ukrainian={false} onClosed={onClosed} />);
    act(() => jest.advanceTimersByTime(STAGE_MOMENT_AUTO_CLOSE_MS));
    expect(screen.getByTestId('level0-stage-moment')).toHaveClass('is-leaving');
    expect(onClosed).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(STAGE_MOMENT_EXIT_MS));
    expect(onClosed).toHaveBeenCalledTimes(1);
  });
});

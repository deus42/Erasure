import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import Level0DockGeorge from '../Level0DockGeorge';
import Level0DockMap from '../Level0DockMap';
import Level0DockProtagonist from '../Level0DockProtagonist';
import Level0DockStep from '../Level0DockStep';
import { createHidzuOperation } from '../../../../game/level0/episode/hidzuOperation';
import { currentStep } from '../../../../game/level0/episode/currentStep';
import { LEVEL0_GEORGE_STAGE_LINES } from '../../../../game/level0/city/streetMoments';
import { createTestLevel0RunState } from '../../../../game/level0/testing/createTestLevel0RunState';
import type { Level0GeorgeStageLineState } from '../useEveningCrossings';

const at = (hhmm: string): number => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

const lineAt = (minute: number): Level0GeorgeStageLineState => {
  const line = LEVEL0_GEORGE_STAGE_LINES.find((candidate) => candidate.minute === minute && candidate.when === 'always');
  if (!line) throw new Error(`no always-line at ${minute}`);
  return { minute: line.minute, text: line.text };
};

const georgeProps = {
  ukrainian: false,
  tier: 'calm' as const,
  surveillance: { level: 'clear' as const, directlyObserved: false },
  fallbackLine: 'Lira is beside the crossing.',
  observationActive: false,
  disabled: false,
  onObserve: jest.fn(),
};

describe('Level0DockGeorge (V2b)', () => {
  it('shows a stage line for ten world minutes from when it arrives, then the feedback line', () => {
    const arrived = at('23:52');
    const view = render(<Level0DockGeorge {...georgeProps} minute={at('23:50')} stageLine={null} stageLineArrivedAt={0} />);
    expect(screen.getByTestId('level0-george-line')).toHaveTextContent('Lira is beside the crossing.');

    const line = lineAt(at('23:50'));
    view.rerender(<Level0DockGeorge {...georgeProps} minute={arrived} stageLine={line} stageLineArrivedAt={arrived} />);
    expect(screen.getByTestId('level0-george-line')).toHaveTextContent(
      'Ten minutes. The route closes at midnight, with or without us.'
    );
    expect(screen.getByTestId('level0-george-line')).toHaveAttribute('data-source', 'stage');

    view.rerender(<Level0DockGeorge {...georgeProps} minute={arrived + 9.9} stageLine={line} stageLineArrivedAt={arrived} />);
    expect(screen.getByTestId('level0-george-line')).toHaveAttribute('data-source', 'stage');
    view.rerender(<Level0DockGeorge {...georgeProps} minute={arrived + 10} stageLine={line} stageLineArrivedAt={arrived} />);
    expect(screen.getByTestId('level0-george-line')).toHaveTextContent('Lira is beside the crossing.');
  });

  it('keeps only the first sentence at Shaken and above', () => {
    const line = lineAt(at('23:20'));
    render(<Level0DockGeorge {...georgeProps} tier="shaken" minute={at('23:20')} stageLine={line} stageLineArrivedAt={at('23:20')} ukrainian />);
    expect(screen.getByTestId('level0-george-line')).toHaveTextContent(/^Десять хвилин до останнього потяга\.$/);
  });

  it('marks pursuit in red and offers the dossier only inside the operation', () => {
    const view = render(
      <Level0DockGeorge
        {...georgeProps}
        minute={at('22:00')}
        stageLine={null}
        stageLineArrivedAt={0}
        surveillance={{ level: 'pursuit', directlyObserved: true }}
        onDossier={jest.fn()}
      />
    );
    expect(screen.getByTestId('level0-dock-george')).toHaveClass('is-pursuit');
    expect(view.container.querySelector('.level0-dock-george__status')).toHaveTextContent('Pursuit');
    expect(screen.getByRole('button', { name: 'What do I know?' })).toBeInTheDocument();
    view.rerender(<Level0DockGeorge {...georgeProps} minute={at('22:00')} stageLine={null} stageLineArrivedAt={0} />);
    expect(screen.queryByRole('button', { name: 'What do I know?' })).not.toBeInTheDocument();
  });
});

describe('Level0DockMap (V2b)', () => {
  it('shows known places with the step target in amber, known cameras as triangles, and no hiding spots', () => {
    const run = createTestLevel0RunState('dock-map');
    run.hidzuEpisode = createHidzuOperation();
    run.hidzuEpisode.operation!.accepted = true;
    run.contacts.naila.consulted = true;
    run.mapKnowledge.discoveredLocationIds.push('hide.service_recess');
    const view = render(<Level0DockMap run={run} ukrainian={false} targets={currentStep(run, false).targets} />);

    const markerIds = [...view.container.querySelectorAll('[data-marker]')].map((node) => node.getAttribute('data-marker'));
    expect(markerIds).toEqual(expect.arrayContaining(['safehouse', 'lira', 'naila', 'brant', 'hidzu', 'camera.logistics.entry', 'camera.logistics.cache', 'hero']));
    expect(markerIds.some((id) => id?.startsWith('hide.'))).toBe(false);
    expect(view.container.querySelectorAll('polygon.level0-dock-map__camera')).toHaveLength(2);
    expect(view.container.querySelectorAll('.level0-dock-map__place.is-target')).toHaveLength(2);
    expect(view.container.querySelector('[data-marker="naila"] .level0-dock-map__place')).toHaveClass('is-target');
    expect(view.container.querySelector('[data-marker="hidzu"] .level0-dock-map__area')).not.toBeNull();
    expect(view.container.querySelector('svg')).toHaveAttribute('viewBox', '180 360 1240 480');
    expect(view.container.querySelectorAll('.level0-dock-map__building').length).toBeGreaterThan(10);
  });
});

describe('Level0DockStep and Level0DockProtagonist (V2b)', () => {
  it('shows the step with done, current and future pips', () => {
    const run = createTestLevel0RunState('dock-step');
    run.hidzuEpisode = createHidzuOperation();
    run.hidzuEpisode.operation!.accepted = true;
    render(<Level0DockStep step={currentStep(run, false)} ukrainian={false} actions={[]} />);
    expect(screen.getByTestId('level0-step-title')).toHaveTextContent('Find a way in: Brant or Naila');
    const pips = [...screen.getByTestId('level0-dock-step').querySelectorAll('.level0-dock-step__pips i')];
    expect(pips.map((pip) => pip.className)).toEqual(['is-done', 'is-now', '', '', '']);
    expect(screen.getByTestId('level0-dock-step')).toHaveTextContent('2 / 5');
  });

  it('dims fragile abilities that Paranoia has locked and names the condition', () => {
    const run = createTestLevel0RunState('dock-protagonist');
    run.paranoia = 45;
    render(
      <Level0DockProtagonist run={run} tier="uneasy" ukrainian={false} disabled={false} characterRef={createRef()} onCharacter={jest.fn()} />
    );
    const abilities = [...screen.getByTestId('level0-dock-protagonist').querySelectorAll('.level0-dock-protagonist__ability')];
    expect(abilities).toHaveLength(3);
    expect(abilities.every((ability) => ability.getAttribute('data-state') === 'locked')).toBe(true);
    expect(abilities[0]).toHaveAttribute('title', 'Locked · Uneasy');
    expect(screen.getByTestId('level0-character-open')).toHaveTextContent('Character C');
  });

  it('carries the Paranoia bar with the tier name and never the number', () => {
    const run = createTestLevel0RunState('dock-paranoia');
    run.paranoia = 34;
    render(
      <Level0DockProtagonist run={run} tier="calm" ukrainian disabled={false} characterRef={createRef()} onCharacter={jest.fn()} />
    );
    const card = screen.getByTestId('level0-dock-protagonist');
    expect(card).toHaveTextContent('Параноя');
    expect(card).toHaveTextContent('Спокій');
    expect(card.textContent).not.toMatch(/34/);
    const meter = screen.getByTestId('level0-paranoia-slider-hud');
    expect(meter).toHaveAttribute('role', 'meter');
    expect(meter).toHaveAttribute('aria-valuenow', '34');
    expect(meter.style.getPropertyValue('--paranoia-position')).toBe('34%');
    expect(card.querySelector('[title="Тривога з 40"]')).not.toBeNull();
  });
});

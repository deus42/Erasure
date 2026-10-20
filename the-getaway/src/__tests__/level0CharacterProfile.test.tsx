import { fireEvent, render, screen, within } from '@testing-library/react';
import Level0CharacterPanel from '../components/level0/Level0CharacterPanel';
import { createInitialLevel0RunState } from '../game/level0/runtime/safehouse';
import type { Level0RunState } from '../game/level0/runtime/types';

const withFacts = (run: Level0RunState, facts: Array<[string, string]>): Level0RunState => {
  for (const [factId, source] of facts) run.facts.known[factId] = { factId, acquisitionIds: [source] };
  return run;
};

describe('Level0CharacterPanel Profile sheet (V2c)', () => {
  it('shows the Profile header, cover, Paranoia scale and abilities with their tags', () => {
    const onDossier = jest.fn();
    render(
      <Level0CharacterPanel
        run={createInitialLevel0RunState('profile', 'cover.neighbor')}
        ukrainian={false}
        onClose={jest.fn()}
        onDossier={onDossier}
      />
    );
    const panel = screen.getByTestId('level0-character-panel');

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Profile' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('level0-character-close')).toHaveTextContent('Close Esc');
    expect(panel).toHaveTextContent('The Neighbor');
    expect(panel.querySelector('.level0-character__zones')).toHaveTextContent('CalmUneasyShakenBreaking');
    expect(screen.getByTestId('level0-paranoia-slider-character')).toHaveAttribute('aria-valuetext', 'Calm');
    expect(panel).not.toHaveTextContent(/operative/i);

    const cards = [...panel.querySelectorAll('.level0-character__acard')].map((card) => [
      card.querySelector('h3')?.textContent,
      card.querySelector('.level0-character__tag')?.textContent,
    ]);
    expect(cards).toEqual([
      ['Read People', 'Lit · fragile'],
      ['Negotiate', 'Lit · fragile'],
      ['Blend In', 'Lit · fragile'],
      ['Terminal Craft', 'Not held'],
      ['Steady Voice', 'Not held'],
      ['Study Naila’s camera topology', 'Fact required'],
      ['Rehearse Brant’s delivery protocol', 'Fact required'],
    ]);
    expect([...panel.querySelectorAll('.level0-character__cost')].map((cost) => cost.textContent)).toEqual(['20 min', '15 min']);

    fireEvent.click(screen.getByTestId('level0-character-dossier'));
    expect(onDossier).toHaveBeenCalledTimes(1);
  });

  it('switches tabs and keeps the latest three facts, with sources, in the left column', () => {
    const run = withFacts(createInitialLevel0RunState('profile-facts', 'cover.neighbor'), [
      ['fact.lira.stakes', 'dialogue.lira'],
      ['fact.lira.medkits_seized', 'dialogue.lira'],
      ['fact.lira.public_entrance', 'dialogue.lira'],
      ['fact.brant.service_route', 'dialogue.brant'],
    ]);
    render(<Level0CharacterPanel run={run} ukrainian={false} onClose={jest.fn()} />);
    const panel = screen.getByTestId('level0-character-panel');

    expect(screen.queryByTestId('level0-character-dossier')).not.toBeInTheDocument();
    const left = panel.querySelector('.level0-character__col .level0-character__known') as HTMLElement;
    expect([...left.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      'Brant identified the screened service bypass · Brant’s delivery protocol',
      'Public delivery processing closes at 22:00 · Lira’s briefing',
      'Lira needs the confiscated clinic medkits · Lira’s briefing',
    ]);

    fireEvent.click(within(left).getByRole('button', { name: 'All 4 facts' }));
    expect(screen.getByTestId('level0-character-tab-facts')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel').querySelectorAll('li')).toHaveLength(4);

    fireEvent.click(screen.getByTestId('level0-character-tab-research'));
    expect(screen.getByRole('tabpanel').querySelectorAll('.level0-character__acard')).toHaveLength(2);
    expect(screen.getByRole('tabpanel')).not.toHaveTextContent('Read People');
  });

  it('marks hardened abilities and speaks Ukrainian', () => {
    const run = createInitialLevel0RunState('profile-uk', 'cover.neighbor');
    run.abilities.heldAbilityIds = [...run.abilities.heldAbilityIds, 'ability.terminal_craft'];
    run.paranoia = 40;
    render(<Level0CharacterPanel run={run} ukrainian onClose={jest.fn()} />);
    const panel = screen.getByTestId('level0-character-panel');

    expect(screen.getByRole('heading', { name: 'Профіль' })).toBeInTheDocument();
    expect(screen.getByTestId('level0-character-tab-abilities')).toHaveTextContent('Здібності');
    expect(panel).toHaveTextContent('Читати людей');
    expect(screen.getAllByText('Згасла · Тривога')).toHaveLength(3);
    expect(screen.getByText('Активна · стійка')).toBeInTheDocument();
    expect(screen.getByText('Немає')).toBeInTheDocument();
    expect(panel).toHaveTextContent('Дослідження в сховку');
    expect(panel).not.toHaveTextContent(/здоров|досвід|рівень/i);
  });
});

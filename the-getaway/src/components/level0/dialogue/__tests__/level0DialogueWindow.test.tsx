import { fireEvent, render, screen, within } from '@testing-library/react';
import Level0DialogueWindow from '../Level0DialogueWindow';
import type { Level0DialogueView } from '../../../../game/level0/episode/dialogueView';

const lira = (patch: Partial<Level0DialogueView> = {}): Level0DialogueView => ({
  kind: 'person',
  speakerId: 'lira',
  name: 'Lira',
  portrait: '/portraits/level0/contact_lira.png',
  gesture: 'She folds a pharmacy receipt into a paper crane and leaves it on the railing for the rain.',
  lines: ['“They took the clinic’s medicine and gave us a receipt. HIDZU calls that compliance.”'],
  answers: [
    { id: 'read_stakes', text: '“Why can’t the clinic just appeal?”', check: { label: 'Read People', lit: true, hint: 'Lit while Calm.' } },
    { id: 'accept', text: '“I’ll bring them back.”', cost: { minutes: 15 } },
    { id: 'handoff', text: '“They’re yours.”', locked: 'Not while watched' },
    { id: 'leave', text: '“Not tonight.”' },
  ],
  ...patch,
});

const at1830 = 18 * 60 + 30;

describe('Level0DialogueWindow (V4a)', () => {
  it('shows portrait, name, gesture, the line and numbered answers, skipping locked ones', () => {
    render(<Level0DialogueWindow view={lira()} ukrainian={false} minute={at1830} onAnswer={jest.fn()} />);
    const dialog = screen.getByTestId('level0-dialogue');
    expect(dialog).toHaveAttribute('data-kind', 'person');
    expect(dialog.querySelector('img')).toHaveAttribute('src', '/portraits/level0/contact_lira.png');
    expect(screen.getByRole('dialog', { name: 'Lira' })).toBe(dialog);
    expect(screen.getByTestId('level0-dialogue-gesture')).toHaveTextContent('paper crane');
    expect(dialog).not.toHaveTextContent(/situation gate|chosen path|condition/i);
    const keys = [...dialog.querySelectorAll('.level0-dialogue__key')].map((key) => key.textContent);
    expect(keys).toEqual(['1', '2', '', '3']);
  });

  it('puts the check on a chip, the cost on the right and the locked reason in place of a cost', () => {
    render(<Level0DialogueWindow view={lira()} ukrainian={false} minute={at1830} onAnswer={jest.fn()} />);
    const stakes = screen.getByTestId('level0-dialogue-answer-read_stakes');
    const chip = stakes.querySelector('.level0-dialogue__chip')!;
    expect(chip).toHaveTextContent('Read People');
    expect(chip).toHaveAttribute('data-lit', 'true');
    expect(chip).toHaveAttribute('title', 'Lit while Calm.');
    expect(within(screen.getByTestId('level0-dialogue-answer-accept')).getByText('15 min → 18:45')).toHaveAttribute('data-kind', 'time');
    const handoff = screen.getByTestId('level0-dialogue-answer-handoff');
    expect(handoff).toBeDisabled();
    expect(handoff).toHaveTextContent('Not while watched');
  });

  it('marks an unlit check, Paranoia, seconds and capture in Ukrainian', () => {
    const view = lira({
      answers: [
        { id: 'consult', text: '«Що мені треба знати?»', check: { label: 'Захист від трасування', lit: false }, cost: { minutes: 15, paranoia: 5 } },
        { id: 'extract', text: 'Відкрити засувку.', cost: { seconds: 6 } },
        { id: 'escape', text: '«Тікати.»', cost: { capture: true } },
      ],
    });
    render(<Level0DialogueWindow view={view} ukrainian minute={at1830} onAnswer={jest.fn()} />);
    const consult = screen.getByTestId('level0-dialogue-answer-consult');
    expect(consult.querySelector('.level0-dialogue__chip')).toHaveTextContent('Захист від трасування · немає');
    expect(consult.querySelector('[data-kind="time"]')).toHaveTextContent('15 хв → 18:45');
    expect(consult.querySelector('[data-kind="paranoia"]')).toHaveTextContent('+5 параної');
    expect(screen.getByTestId('level0-dialogue-answer-extract')).toHaveTextContent('6 с');
    expect(screen.getByTestId('level0-dialogue-answer-escape').querySelector('[data-kind="danger"]')).toHaveTextContent('Затримання');
  });

  it('answers with 1–9 over open answers only and ignores locked ones', () => {
    const onAnswer = jest.fn();
    render(<Level0DialogueWindow view={lira()} ukrainian={false} minute={at1830} onAnswer={onAnswer} />);
    fireEvent.keyDown(window, { key: '2' });
    expect(onAnswer).toHaveBeenLastCalledWith('accept');
    fireEvent.keyDown(window, { key: '3' });
    expect(onAnswer).toHaveBeenLastCalledWith('leave');
    fireEvent.keyDown(window, { key: '7' });
    fireEvent.click(screen.getByTestId('level0-dialogue-answer-handoff'));
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });

  it('keeps history only on request with H, after the first answer', () => {
    const view = lira();
    const { rerender } = render(<Level0DialogueWindow view={view} ukrainian={false} minute={at1830} onAnswer={jest.fn()} />);
    fireEvent.keyDown(window, { key: 'h' });
    expect(screen.queryByTestId('level0-dialogue-history')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('level0-dialogue-answer-read_stakes'));
    rerender(<Level0DialogueWindow view={lira({ lines: ['“An appeal needs a recognized clinic.”'], outcome: 'She isn’t asking for herself.' })} ukrainian={false} minute={at1830} onAnswer={jest.fn()} />);
    expect(screen.getByTestId('level0-dialogue-outcome')).toHaveTextContent('She isn’t asking for herself.');
    expect(screen.queryByTestId('level0-dialogue-history')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'H' });
    const history = screen.getByTestId('level0-dialogue-history');
    expect(history).toHaveTextContent('Lira“They took the clinic');
    expect(history).toHaveTextContent('You“Why can’t the clinic just appeal?”');
  });

  it('draws objects with a plate and no portrait, and George with his orb', () => {
    const { rerender } = render(
      <Level0DialogueWindow
        view={{ kind: 'object', speakerId: 'locker', name: 'HIDZU · Service locker', lines: ['Contents held pending verification.'], answers: [{ id: 'leave', text: 'Step away.' }] }}
        ukrainian={false}
        minute={at1830}
        onAnswer={jest.fn()}
      />
    );
    const object = screen.getByTestId('level0-dialogue');
    expect(object).toHaveAttribute('data-kind', 'object');
    expect(object.querySelector('img')).toBeNull();
    expect(object.querySelector('.level0-dialogue__plate')).toHaveTextContent('HIDZU · Service locker');
    rerender(
      <Level0DialogueWindow
        view={{ kind: 'george', speakerId: 'george', name: 'George', lines: ['“I can tell you what we know.”'], hint: 'Click to move · WASD · E interact · O observe', answers: [{ id: 'begin', text: 'Step outside.' }] }}
        ukrainian={false}
        minute={at1830}
        onAnswer={jest.fn()}
      />
    );
    const george = screen.getByTestId('level0-dialogue');
    expect(george).toHaveAttribute('data-kind', 'george');
    expect(george.querySelector('.george-orb')).not.toBeNull();
    expect(george).toHaveTextContent('Click to move · WASD');
  });
});

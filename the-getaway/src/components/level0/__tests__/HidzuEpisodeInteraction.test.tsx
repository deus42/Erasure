import { fireEvent, render, screen } from '@testing-library/react';
import { HidzuEpisodeInteraction } from '../HidzuEpisodeInteraction';
import { createHidzuEpisode, episodeProgress, HIDZU_EPISODE_CHOICE } from '../../../game/level0/episode/hidzuEpisode';
import { chooseOperation, createHidzuOperation, OPERATION_CHOICE, setOperationNode, syncOperation } from '../../../game/level0/episode/hidzuOperation';
import { createInitialLevel0RunState } from '../../../game/level0/runtime/safehouse';

const liraRun = () => setOperationNode(
  chooseOperation(syncOperation(createInitialLevel0RunState('interaction', 'cover.neighbor'), createHidzuOperation()), 'begin'),
  'lira',
);

describe('HIDZU interaction input ownership', () => {
  it('focuses the first open answer, traps tab inside the window and emits the chosen action', () => {
    const state = createHidzuEpisode();
    state.progress = { ...episodeProgress(state), conversation: 'worker' };
    const listener = jest.fn();
    window.addEventListener(HIDZU_EPISODE_CHOICE, listener);
    const { unmount } = render(<HidzuEpisodeInteraction episode={state} ukrainian={false} />);
    const buttons = screen.getAllByRole('button');
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.click(buttons[0]);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe('route');
    unmount();
    window.removeEventListener(HIDZU_EPISODE_CHOICE, listener);
  });

  it('renders Ukrainian choices and leaves no hidden interaction when closed', () => {
    const state = createHidzuEpisode();
    const { rerender } = render(<HidzuEpisodeInteraction episode={state} ukrainian />);
    expect(screen.queryByRole('dialog')).toBeNull();
    state.progress = { ...episodeProgress(state), conversation: 'cache' };
    rerender(<HidzuEpisodeInteraction episode={state} ukrainian />);
    expect(screen.getByRole('button', { name: /Відкрити шафу · 6 секунд/ })).toBeTruthy();
  });

  it('draws Lira as a conversation with no rule card and no system lines', () => {
    const run = liraRun();
    render(<HidzuEpisodeInteraction episode={run.hidzuEpisode!} ukrainian={false} run={run} />);
    expect(screen.getByRole('dialog', { name: 'Lira' })).toBeTruthy();
    expect(screen.queryByTestId('level0-gate-verdict')).toBeNull();
    expect(screen.getByTestId('level0-dialogue-lines')).not.toHaveTextContent(/Clear and unobserved|SITUATION|Chosen path/);
    expect(screen.getByTestId('level0-dialogue-answer-read_stakes')).toHaveTextContent('Read People');
  });

  it('shows the briefing before sending accept, sends it on continue, and treats Esc as continue', () => {
    const listener = jest.fn();
    window.addEventListener(OPERATION_CHOICE, listener);
    const run = liraRun();
    const { unmount } = render(<HidzuEpisodeInteraction episode={run.hidzuEpisode!} ukrainian={false} run={run} />);
    fireEvent.keyDown(window, { key: '2' });
    expect(listener).not.toHaveBeenCalled();
    expect(screen.getByTestId('level0-dialogue-lines')).toHaveTextContent('service locker behind the delivery checkpoint');
    expect(screen.getByTestId('level0-dialogue-outcome')).toHaveTextContent('Lira nods once');
    const shell = jest.fn();
    window.addEventListener('keydown', shell);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(shell).not.toHaveBeenCalled();
    expect(listener.mock.calls.map((call) => (call[0] as CustomEvent).detail)).toEqual(['accept']);
    window.removeEventListener('keydown', shell);
    unmount();
    window.removeEventListener(OPERATION_CHOICE, listener);
  });
});

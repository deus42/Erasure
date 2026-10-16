import { fireEvent, render, screen } from '@testing-library/react';
import { HidzuEpisodeInteraction } from '../HidzuEpisodeInteraction';
import { createHidzuEpisode, episodeProgress, HIDZU_EPISODE_CHOICE } from '../../../game/level0/episode/hidzuEpisode';

describe('HIDZU interaction input ownership', () => {
  it('focuses explicit choices, traps tab and emits the chosen action', () => {
    const state = createHidzuEpisode();
    state.progress = {...episodeProgress(state), conversation:'worker'};
    const listener = jest.fn();
    window.addEventListener(HIDZU_EPISODE_CHOICE, listener);
    const {unmount} = render(<HidzuEpisodeInteraction episode={state} ukrainian={false} />);
    const buttons = screen.getAllByRole('button');
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(window, {key:'Tab',shiftKey:true});
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(window, {key:'Tab'});
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.click(buttons[0]);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe('route');
    unmount();window.removeEventListener(HIDZU_EPISODE_CHOICE, listener);
  });
  it('renders Ukrainian choices and leaves no hidden interaction when closed', () => {
    const state = createHidzuEpisode();
    const {rerender} = render(<HidzuEpisodeInteraction episode={state} ukrainian />);
    expect(screen.queryByRole('dialog')).toBeNull();
    state.progress = {...episodeProgress(state),conversation:'cache'};
    rerender(<HidzuEpisodeInteraction episode={state} ukrainian />);
    expect(screen.getByRole('button',{name:'Відкрити шафу · 6 секунд'})).toBeTruthy();
  });
});

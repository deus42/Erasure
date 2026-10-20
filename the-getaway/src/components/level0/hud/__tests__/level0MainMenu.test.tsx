import { fireEvent, render, screen } from '@testing-library/react';
import Level0MainMenu, { type Level0MainMenuProps } from '../Level0MainMenu';

const handlers = () => ({
  onNewGame: jest.fn(),
  onContinue: jest.fn(),
  onRestart: jest.fn(),
  onBible: jest.fn(),
  onToggleLanguage: jest.fn(),
});

const renderMenu = (props: Partial<Level0MainMenuProps> = {}) => {
  const callbacks = handlers();
  render(
    <Level0MainMenu
      ukrainian={false}
      covered={false}
      save={null}
      departureTime={null}
      retiredSave={false}
      {...callbacks}
      {...props}
    />
  );
  return callbacks;
};

describe('Level0MainMenu (V2c)', () => {
  it('shows the May card with the save time and cover on Continue', () => {
    const callbacks = renderMenu({ save: { time: '21:37', cover: 'The Neighbor' }, departureTime: '20:55' });
    const menu = screen.getByTestId('level0-start-menu');

    expect(menu).toHaveTextContent('The Getaway · Level 0');
    expect(screen.getByRole('heading', { name: 'Tokyo Escape' })).toBeInTheDocument();
    expect(menu).toHaveTextContent('One evening. One district. Medicine for Lira, a way out for you.');
    expect(screen.getByTestId('level0-continue')).toHaveTextContent('Continue 21:37 · The Neighbor');
    expect(screen.getByTestId('level0-restart-attempt-menu')).toHaveTextContent('Restart from departure 20:55');
    expect(screen.getByTestId('level0-bible-open')).toHaveTextContent('Game Design Bible F1');
    expect(screen.getByTestId('level0-locale-toggle')).toHaveTextContent('Language EN');
    expect(menu).toHaveTextContent('Alpha · Level 0');
    expect(menu).toHaveTextContent('HIDZU civic notice');
    expect(menu).toHaveTextContent('Curfew begins at 22:00.');
    expect(menu).not.toHaveTextContent(/operative/i);

    fireEvent.click(screen.getByTestId('level0-new-game'));
    fireEvent.click(screen.getByTestId('level0-continue'));
    fireEvent.click(screen.getByTestId('level0-restart-attempt-menu'));
    fireEvent.click(screen.getByTestId('level0-bible-open'));
    fireEvent.click(screen.getByTestId('level0-locale-toggle'));
    expect(callbacks.onNewGame).toHaveBeenCalledTimes(1);
    expect(callbacks.onContinue).toHaveBeenCalledTimes(1);
    expect(callbacks.onRestart).toHaveBeenCalledTimes(1);
    expect(callbacks.onBible).toHaveBeenCalledTimes(1);
    expect(callbacks.onToggleLanguage).toHaveBeenCalledTimes(1);
  });

  it('hides Continue without a save and Restart without a departure', () => {
    renderMenu();
    expect(screen.queryByTestId('level0-continue')).not.toBeInTheDocument();
    expect(screen.queryByTestId('level0-restart-attempt-menu')).not.toBeInTheDocument();
    expect(screen.getByTestId('level0-new-game')).toHaveTextContent('New game');
  });

  it('speaks Ukrainian and marks the current language in the footer', () => {
    renderMenu({ ukrainian: true, save: { time: '19:05', cover: 'Сусід' }, departureTime: '20:55', retiredSave: true });
    const menu = screen.getByTestId('level0-start-menu');

    expect(menu).toHaveTextContent('The Getaway · Рівень 0');
    expect(menu).toHaveTextContent('Один вечір. Один квартал. Ліки для Ліри, вихід для тебе.');
    expect(screen.getByTestId('level0-new-game')).toHaveTextContent('Нова гра');
    expect(screen.getByTestId('level0-continue')).toHaveTextContent('Продовжити 19:05 · Сусід');
    expect(screen.getByTestId('level0-restart-attempt-menu')).toHaveTextContent('Заново з виходу 20:55');
    expect(screen.getByTestId('level0-locale-toggle')).toHaveTextContent('Мова УК');
    expect(screen.getByTestId('retired-save-notice')).toBeInTheDocument();
    expect(menu).toHaveTextContent('Альфа · Рівень 0');
    expect(menu).toHaveTextContent('Громадське повідомлення HIDZU');
    expect(menu.querySelector('.level0-menu__foot b.is-current')).toHaveTextContent('УК');
  });

  it('goes inert while the Bible covers it', () => {
    renderMenu({ covered: true });
    const menu = screen.getByTestId('level0-start-menu');
    expect(menu).toHaveAttribute('aria-hidden', 'true');
    expect(menu).toHaveAttribute('inert');
  });
});

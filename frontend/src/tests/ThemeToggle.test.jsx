import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it } from 'vitest';
import { createAppStore } from '../app/store.js';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles between light and dark theme and updates DOM class', () => {
    const store = createAppStore({
      theme: { mode: 'light' },
    });

    render(
      <Provider store={store}>
        <ThemeToggle />
      </Provider>
    );

    const button = screen.getByRole('button', { name: /switch to dark theme/i });
    fireEvent.click(button);

    expect(store.getState().theme.mode).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('cloudx-theme')).toBe('dark');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { ThemeProvider } from '../context/ThemeContext';

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles between light and dark theme and updates DOM class', () => {
    render(
      <ThemeProvider initialMode="light">
        <ThemeToggle />
      </ThemeProvider>
    );

    const button = screen.getByRole('button', { name: /switch to dark theme/i });
    fireEvent.click(button);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('cloudx-theme')).toBe('dark');
  });

  it('supports sidebar toggle variant with aria-pressed state', () => {
    render(
      <ThemeProvider initialMode="light">
        <ThemeToggle variant="sidebar" />
      </ThemeProvider>
    );

    const sidebarToggle = screen.getByRole('button', { name: /switch to dark theme/i });
    expect(sidebarToggle).toHaveAttribute('aria-pressed', 'false');
    expect(sidebarToggle).toHaveTextContent('Dark mode');

    fireEvent.click(sidebarToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

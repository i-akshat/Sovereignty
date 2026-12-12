import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/database';
import { setActiveVaultKey, setVaultRequired } from '../security/vaultCrypto';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

afterAll(() => {
  // ScrollTrigger owns a global sync timer; stop it before jsdom tears down RAF.
  ScrollTrigger.disable(false, true);
});

describe('Sovereignty End-to-End Component Workflows', () => {
  beforeEach(async () => {
    setActiveVaultKey(null);
    setVaultRequired(false);
    await db.delete();
    await db.open();
    window.history.pushState({}, '', '/');
  });

  async function dismissOpening(user: ReturnType<typeof userEvent.setup>) {
    const openBtn = await screen.findByRole('button', { name: /Open your journal/i }).catch(() => null);
    if (openBtn) {
      await user.click(openBtn);
    }
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Entering Sovereignty/i })).not.toBeInTheDocument();
    });
  }

  it('opens straight into the Sanctuary with no password gate and persists theme & reduced-motion updates', async () => {
    render(<App />);
    const user = userEvent.setup();
    await dismissOpening(user);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /For the days/i })).toBeInTheDocument();
    });

    const prefsLinks = screen.getAllByRole('link', { name: /Preferences/i });
    await user.click(prefsLinks[0]);

    await waitFor(() => {
      expect(screen.getByText(/Diary Preferences/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Warm Parchment/i }));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    const reducedMotionCheckbox = screen.getByLabelText(/Reduced Motion/i);
    await user.click(reducedMotionCheckbox);
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true');
    });
  });

  it('opens Quick Capture and saves a new Studio task without requiring a passphrase', async () => {
    render(<App />);
    const user = userEvent.setup();
    await dismissOpening(user);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /For the days/i })).toBeInTheDocument();
    });

    const captureButtons = screen.getAllByRole('button', { name: /Quick Capture/i });
    await user.click(captureButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /Quick Capture/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Studio Task/i }));
    await user.type(screen.getByPlaceholderText(/What needs doing/i), 'Bind autumn essays');
    await user.click(screen.getByRole('button', { name: 'Keep this' }));

    await waitFor(async () => {
      const tasks = await db.tasks.toArray();
      expect(tasks.some((t) => t.title === 'Bind autumn essays')).toBe(true);
    });
  });
});

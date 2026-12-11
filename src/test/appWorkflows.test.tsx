import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { db } from '../db/database';
import { lockLocalVault } from '../security/vault';
import { setVaultRequired } from '../security/vaultCrypto';

describe('Sovereignty End-to-End Component Workflows', () => {
  beforeEach(async () => {
    lockLocalVault();
    await db.delete();
    await db.open();
    setVaultRequired(false);
    window.history.pushState({}, '', '/');
  });

  it('renders Personal Home with seeded sample universe and allows theme & reduced-motion updates', async () => {
    render(<App />);
    await createTestKey();
    await waitFor(() => {
      expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
      expect(screen.getByText(/A few pages to get you started/i)).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const prefsLinks = screen.getAllByRole('link', { name: /Preferences/i });
    await user.click(prefsLinks[0]);

    await waitFor(() => {
      expect(screen.getByText(/Universe Preferences/i)).toBeInTheDocument();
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

  it('opens Quick Capture and saves a new Studio task', async () => {
    render(<App />);
    await createTestKey();
    await waitFor(() => {
      expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const captureButtons = screen.getAllByRole('button', { name: /Quick Capture/i });
    await user.click(captureButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /Quick Capture/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Studio Task/i }));
    await user.type(screen.getByPlaceholderText(/What needs doing/i), 'Bind autumn essays');
    await user.click(screen.getByRole('button', { name: /Save Locally/i }));

    await waitFor(async () => {
      const tasks = await db.tasks.toArray();
      expect(tasks.some((t) => t.title === 'Bind autumn essays')).toBe(true);
    });
  });
});

async function createTestKey() {
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: /Set your journal key/i });
  await user.type(screen.getByLabelText(/Create passphrase/i), 'A quiet test passphrase');
  await user.type(screen.getByLabelText(/Repeat passphrase/i), 'A quiet test passphrase');
  await user.click(screen.getByLabelText(/forgotten passphrase cannot be recovered/i));
  await user.click(screen.getByRole('button', { name: /Seal this journal/i }));
  await waitFor(() => expect(screen.getByText(/Welcome back/i)).toBeInTheDocument(), { timeout: 15000 });
}

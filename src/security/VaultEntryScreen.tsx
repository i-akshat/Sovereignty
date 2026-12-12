import React, { useState } from 'react';
import { Feather, KeyRound, LockKeyhole } from 'lucide-react';

interface VaultEntryScreenProps {
  mode: 'setup' | 'locked';
  onUnlock: (passphrase: string) => Promise<boolean>;
  onCreate: (passphrase: string, onProgress?: (completed: number, total: number) => void) => Promise<void>;
}

export const VaultEntryScreen: React.FC<VaultEntryScreenProps> = ({ mode, onUnlock, onCreate }) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [migration, setMigration] = useState<{ completed: number; total: number } | null>(null);
  const setup = mode === 'setup';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (setup && passphrase.length < 12) {
      setError('Use at least 12 characters. A short sentence is easier to remember.');
      return;
    }
    if (setup && passphrase !== confirmation) {
      setError('Those passphrases do not match yet.');
      return;
    }
    setBusy(true);
    try {
      if (setup) {
        await onCreate(passphrase, (completed, total) => setMigration({ completed, total }));
      } else if (!(await onUnlock(passphrase))) {
        setError('That key did not open this journal. Take your time and try again.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The journal could not be prepared. Your original pages were kept.');
    } finally {
      setBusy(false);
      setMigration(null);
    }
  };

  return (
    <main className="vault-entry-screen paper-grain">
      <div className="vault-entry-wash" aria-hidden="true" />
      <section className="vault-entry-panel" aria-labelledby="vault-heading">
        <div className="vault-seal" aria-hidden="true">
          <span className="vault-seal-ring" />
          {setup ? <Feather /> : <LockKeyhole />}
        </div>
        <div className="vault-kicker">A private place, kept here</div>
        <h1 id="vault-heading" className="font-editorial">
          {setup ? 'Set your journal key' : 'The pages are yours'}
        </h1>
        <p className="vault-entry-copy">
          {setup
            ? 'Add optional passphrase encryption to this device. Your diary opens without a password unless you choose this extra protection.'
            : 'This diary was encrypted on this device. Enter its passphrase to open it.'}
        </p>

        <form className="vault-entry-form" onSubmit={submit}>
          <label className="vault-field-label" htmlFor="vault-passphrase">
            {setup ? 'Create passphrase' : 'Passphrase'}
          </label>
          <div className="vault-passphrase-wrap">
            <input
              id="vault-passphrase"
              type={showPassphrase ? 'text' : 'password'}
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              autoComplete={setup ? 'new-password' : 'current-password'}
              minLength={setup ? 12 : undefined}
              required
              autoFocus
              disabled={busy}
              className="vault-passphrase-input"
            />
            <button type="button" className="vault-reveal" onClick={() => setShowPassphrase((shown) => !shown)} aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}>
              {showPassphrase ? 'Hide' : 'Show'}
            </button>
          </div>

          {setup && <>
            <label className="vault-field-label" htmlFor="vault-confirmation">Repeat passphrase</label>
            <input
              id="vault-confirmation"
              type={showPassphrase ? 'text' : 'password'}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              required
              disabled={busy}
              className="vault-passphrase-input"
            />
            <label className="vault-acknowledge">
              <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} disabled={busy} />
              <span>I understand that a forgotten passphrase cannot be recovered. I will keep a backup somewhere I control.</span>
            </label>
          </>}

          {error && <p className="vault-entry-error" role="alert">{error}</p>}
          {busy && <div className="vault-migration-status" role="status">
            <span className="vault-status-mark" />
            {migration
              ? `Sealing local records · ${migration.completed} of ${migration.total}`
              : 'Deriving your key and preparing the private pages…'}
          </div>}

          <button className="vault-submit" type="submit" disabled={busy || (setup && !acknowledged)}>
            <KeyRound size={16} />
            {busy ? 'One quiet moment…' : setup ? 'Seal this journal' : 'Open my journal'}
          </button>
        </form>

        <div className="vault-local-note">
          <strong>{setup ? 'Optional protection. No account.' : 'Encrypted on this device.'}</strong>
          <span>{setup ? 'Without this extra key, your private pages remain on this device and are not sent anywhere. You can keep writing without setting a passphrase.' : 'Words, titles, tags, and attachments are encrypted here with AES-GCM. A hostile script running in this browser could still read pages while they are open.'}</span>
        </div>
      </section>
    </main>
  );
};

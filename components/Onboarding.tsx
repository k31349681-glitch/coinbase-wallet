'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Copy, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck, Sparkles, TriangleAlert } from 'lucide-react';
import { useApp } from './AppProvider';
import { BaseMark, Sheet } from './ui';
import type { ReactNode } from 'react';
import { copyText, errorMessage } from '@/lib/format';
import { generateMnemonic, isValidMnemonic, normalizeMnemonic } from '@/lib/wallet';

type Mode = 'welcome' | 'unlock' | 'import' | 'phrase' | 'verify' | 'password';

const VERIFY_POSITIONS = [1, 5, 9];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: (value: string) => void; placeholder: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-wrap">
      <input className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} />
      <button type="button" className="input-action" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
    </div>
  );
}

export function Onboarding() {
  const { status, createWallet, importWallet, unlock, lock } = useApp();
  const [mode, setMode] = useState<Mode>(status === 'locked' ? 'unlock' : 'welcome');
  const [phrase, setPhrase] = useState('');
  const [importText, setImportText] = useState('');
  const [answers, setAnswers] = useState<(string | null)[]>([null, null, null]);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const words = useMemo(() => phrase.split(' ').filter(Boolean), [phrase]);
  const verifyOptions = useMemo(() => VERIFY_POSITIONS.map((position) => {
    const correct = words[position];
    const decoys = shuffle([...new Set(words.filter((word, index) => index !== position && word !== correct))]).slice(0, 3);
    return shuffle([correct, ...decoys]);
  }), [words]);

  const startCreate = () => {
    setPhrase(generateMnemonic());
    setAnswers([null, null, null]);
    setError('');
    setMode('phrase');
  };

  const handleVerify = () => {
    const ok = VERIFY_POSITIONS.every((position, index) => answers[index] === words[position]);
    if (!ok) {
      setError('Those words are not in the right order. Try again.');
      setAnswers([null, null, null]);
      return;
    }
    setError('');
    setMode('password');
  };

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) { setError('Use at least 8 characters for your local password.'); return; }
    if (password !== confirm) { setError('The passwords do not match.'); return; }
    setBusy(true);
    try {
      if (words.length > 0) await createWallet(normalizeMnemonic(phrase), password);
      else await importWallet(normalizeMnemonic(importText), password);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally { setBusy(false); }
  };

  const submitImport = (event: FormEvent) => {
    event.preventDefault();
    if (!isValidMnemonic(importText)) { setError('Enter a valid 12-word or 24-word recovery phrase.'); return; }
    setError(''); setPassword(''); setConfirm(''); setMode('password');
  };

  const submitUnlock = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!password) { setError('Enter your password.'); return; }
    setBusy(true);
    try { await unlock(password); } catch (unlockError) { setError(errorMessage(unlockError)); } finally { setBusy(false); }
  };

  const top = (onBack?: () => void) => (
    <div className="between" style={{ padding: '14px 18px' }}>
      {onBack ? <button type="button" className="icon-btn" onClick={onBack} aria-label="Back"><ArrowLeft size={20} /></button> : <span style={{ width: 42 }} />}
      <div className="row" style={{ gap: 8 }}><BaseMark size={28} /><strong>Coinbase Wallet</strong></div>
      <span style={{ width: 42 }} />
    </div>
  );

  if (mode === 'welcome') {
    return (
      <div className="app-bg">
        <div className="shell center-shell" style={{ paddingBottom: 30 }}>
          <div className="grow" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '28px 22px 12px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}><BaseMark size={72} /></div>
            <div className="eyebrow" style={{ marginBottom: 10 }}>Self-custody wallet</div>
            <h1 className="hero-title" style={{ fontSize: 32, letterSpacing: '-0.035em' }}>Your crypto,<br /><span style={{ color: '#0052FF' }}>your control.</span></h1>
            <p className="body-copy" style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>A self-custody wallet for Base, Ethereum, BNB Smart Chain and Solana. Your keys stay on this device.</p>
            <div className="card" style={{ marginTop: 18, padding: 14, textAlign: 'left' }}>
              {[
                [Sparkles, 'Create a wallet', 'New wallet and a 12-word recovery phrase'],
                [KeyRound, 'Import a wallet', 'Use an existing 12 or 24 word recovery phrase'],
                [ShieldCheck, 'Keys stay on your device', 'We never store your phrase or private keys.'],
              ].map(([Icon, title, text]) => {
                const I = Icon as typeof Sparkles;
                return <div className="row" key={title as string} style={{ alignItems: 'flex-start', marginBottom: 10 }}><span className="quick-icon"><I size={17} /></span><div><strong style={{ fontSize: 14 }}>{title as string}</strong><div className="small muted">{text as string}</div></div></div>;
              })}
            </div>
          </div>
          <div className="page-pad stack">
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startCreate}>Create a new wallet</button>
            <button type="button" className="btn btn-secondary btn-lg btn-block" onClick={() => { setError(''); setImportText(''); setMode('import'); }}>I already have a Coinbase account</button>
            <p className="tiny muted" style={{ textAlign: 'center' }}>By continuing you agree to the Terms and Privacy Policy. Wallet activity is self-custody.</p>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'unlock') {
    return (
      <div className="app-bg">
        <div className="shell center-shell">
          {top()}
          <div className="page-pad" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18, transform: 'scale(0.95)' }}><BaseMark size={64} /></div>
              <h1 className="h1" style={{ fontSize: 26, marginTop: 4 }}>Unlock wallet</h1>
              <p className="body-copy" style={{ marginTop: 6, color: 'var(--muted)', fontSize: 15 }}>Enter your password to unlock this wallet. Your keys stay on this device.</p>
            </div>
            <form className="stack" onSubmit={submitUnlock}>
              <PasswordInput value={password} onChange={(value) => { setPassword(value); setError(''); }} placeholder="Password" autoComplete="current-password" />
              {error && <p className="form-error"><TriangleAlert size={15} />{error}</p>}
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <><span className="spinner" />Unlocking…</> : <><LockKeyhole size={18} />Unlock wallet</>}</button>
            </form>
            <button type="button" className="text-link" style={{ marginTop: 18 }} onClick={() => setShowHelp(true)}>Forgot password?</button>
          </div>
          {showHelp && (
            <Sheet title="Forgot password" onClose={() => setShowHelp(false)}>
              <div className="stack">
                <p className="body-copy">Your password only unlocks the encrypted vault on this device. It cannot be recovered or reset. You can remove the local vault and restore the wallet with its recovery phrase.</p>
                <button type="button" className="btn btn-danger btn-block" onClick={async () => { setShowHelp(false); await lock(); import('@/lib/wallet').then((m) => m.removeVault()); setMode('import'); setPhrase(generateMnemonic()); setError(''); }}>Remove this vault and restore with a phrase</button>
                <button type="button" className="btn btn-secondary btn-block" onClick={() => setShowHelp(false)}>Cancel</button>
              </div>
            </Sheet>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'phrase') {
    return (
      <div className="app-bg">
        <div className="shell center-shell">
          {top(() => { setMode('welcome'); setPhrase(''); })}
          <div className="page-pad stack fade-up">
            <div><div className="eyebrow">Step 1 of 3</div><h1 className="h1" style={{ marginTop: 6 }}>Your recovery phrase</h1><p className="body-copy" style={{ marginTop: 8 }}>Write these 12 words down in order and keep them offline. Anyone with this phrase controls your wallet.</p></div>
            <div className="notice notice-warn"><TriangleAlert size={16} /><span><strong>Never share this phrase.</strong> This wallet will never ask for it.</span></div>
            <ol className="phrase-grid">{words.map((word, index) => <li key={`${word}-${index}`}><span>{index + 1}</span>{word}</li>)}</ol>
            <button type="button" className="btn btn-secondary btn-block" onClick={async () => { try { await copyText(phrase); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setError('Could not copy. Write it down manually.'); } }}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Copied' : 'Copy phrase'}</button>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => { setError(''); setAnswers([null, null, null]); setMode('verify'); }}>I saved it — continue</button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'verify') {
    return (
      <div className="app-bg">
        <div className="shell center-shell">
          {top(() => setMode('phrase'))}
          <div className="page-pad stack fade-up">
            <div><div className="eyebrow">Step 2 of 3</div><h1 className="h1" style={{ marginTop: 6 }}>Confirm your phrase</h1><p className="body-copy" style={{ marginTop: 8 }}>Pick the missing words in the right order.</p></div>
            {VERIFY_POSITIONS.map((position, row) => (
              <div className="verify-row" key={position}>
                <div className="small muted">Word <strong style={{ color: 'var(--text)' }}>#{position + 1}</strong></div>
                <div className="verify-options">{verifyOptions[row].map((option) => {
                  const selected = answers[row] === option;
                  return <button type="button" key={option} className={`verify-option ${selected ? 'selected' : ''}`} onClick={() => { setAnswers((current) => current.map((value, index) => index === row ? option : value)); setError(''); }}>{option}</button>;
                })}</div>
              </div>
            ))}
            {error && <p className="form-error"><TriangleAlert size={15} />{error}</p>}
            <button type="button" className="btn btn-primary btn-lg btn-block" disabled={answers.some((answer) => !answer)} onClick={handleVerify}>Confirm phrase</button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'import') {
    return (
      <div className="app-bg">
        <div className="shell center-shell">
          {top(() => setMode('welcome'))}
          <form className="page-pad stack fade-up" onSubmit={submitImport}>
            <div><div className="eyebrow">Import wallet</div><h1 className="h1" style={{ marginTop: 6 }}>Use a recovery phrase</h1><p className="body-copy" style={{ marginTop: 8 }}>Enter 12 or 24 words, separated by spaces. Your phrase is encrypted on this device and never sent to our servers.</p></div>
            <label className="field"><span className="field-label">Recovery phrase</span><textarea className="textarea mono" rows={4} value={importText} onChange={(e) => { setImportText(e.target.value); setError(''); }} placeholder="word one word two word three…" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label>
            {error && <p className="form-error"><TriangleAlert size={15} />{error}</p>}
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!importText.trim()}>Continue</button>
            <div className="notice"><ShieldCheck size={16} /><span>Same phrase, same addresses. Coinbase Wallet derives Base, Ethereum, BNB Smart Chain and Solana accounts from it.</span></div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-bg">
      <div className="shell center-shell">
        {top(() => setMode(phrase && words.length ? 'verify' : 'import'))}
        <form className="page-pad stack fade-up" onSubmit={submitPassword}>
          <div><div className="eyebrow">Step 3 of 3</div><h1 className="h1" style={{ marginTop: 6 }}>Set your password</h1><p className="body-copy" style={{ marginTop: 8 }}>This encrypts the wallet vault on this device. It does not replace your recovery phrase and cannot be reset.</p></div>
          <label className="field"><span className="field-label">Password</span><PasswordInput value={password} onChange={setPassword} placeholder="At least 8 characters" autoComplete="new-password" /></label>
          <label className="field"><span className="field-label">Confirm password</span><PasswordInput value={confirm} onChange={setConfirm} placeholder="Type it again" autoComplete="new-password" /></label>
          {error && <p className="form-error"><TriangleAlert size={15} />{error}</p>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <><span className="spinner" />Securing your wallet…</> : 'Create wallet'}</button>
          <div className="notice"><ShieldCheck size={16} /><span>Your keys are derived in your browser. We never receive them.</span></div>
        </form>
      </div>
    </div>
  );
}

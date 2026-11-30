'use client';

import { useState, useEffect } from 'react';
import { setStoredLocale }     from '../lib/locale';

// ─── Constants ────────────────────────────────────────────────────────────────

const VAULT_MSGS = [
  'Vault is standing by.',
  'Vault is scanning your identity.',
  'Vault is verifying credentials.',
  'Vault is checking the ledger.',
  'Vault is securing your session.',
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

type VaultMode   = 'signin' | 'signup';
type VaultStep   = 'email' | 'pin' | 'signup-details' | 'success';
type VaultSource = 'arena' | 'tv-pro' | 'tv-viewer' | 'pricing' | null;

type VaultUser = {
  email:       string;
  name:        string;
  brand:       string;
  trialStatus: string;
  role:        string;
};

type Props = {
  open:         boolean;
  onClose:      () => void;
  onSuccess:    (user: VaultUser) => void;
  redirectTo?:  string;
  defaultMode?: VaultMode;
  source?:      VaultSource;
};

// ─── Session writer ───────────────────────────────────────────────────────────

function writeSession(
  session: VaultUser & {
    membershipTier?: string;
    streakDays?:     number;
    lastActiveDate?: string | null;
  }
) {
  // PR #10 Change 3: do NOT write the arena_session cookie here — the
  // server-set HttpOnly cookie from /api/session/set stands. (The JS-written
  // SameSite=Lax cookie overwrote it, killing HttpOnly and breaking
  // cross-site /api/me reads. Expiry is identical server-side: 90d team/super,
  // else 3d.)
  localStorage.setItem('arena_user', JSON.stringify({
    email:          session.email,
    name:           session.name,
    brand:          session.brand,
    trialStatus:    session.trialStatus,
    role:           session.role,
    membershipTier: session.membershipTier || 'trial',
    streakDays:     session.streakDays     || 0,
    lastActiveDate: session.lastActiveDate || null,
  }));
}

// ─── Role-based redirect ──────────────────────────────────────────────────────
// source overrides role-based defaults when present.

function resolveRedirect(
  role:        string,
  redirectTo?: string,
  source?:     VaultSource,
): string {
  if (redirectTo)             return redirectTo;
  if (source === 'tv-pro')    return '/dashboard/user?welcome=tv';
  if (source === 'tv-viewer') return '/tv';
  if (role === 'super')       return '/dashboard/antcpu';
  if (role === 'admin')       return '/dashboard/users';
  return '/dashboard/user';
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function VaultModal({
  open,
  onClose,
  onSuccess,
  redirectTo,
  defaultMode = 'signin',
  source      = null,
}: Props) {

  const [mode,      setMode]      = useState<VaultMode>(defaultMode);
  const [step,      setStep]      = useState<VaultStep>('email');
  const [email,     setEmail]     = useState('');
  const [pin,       setPin]       = useState('');
  const [name,      setName]      = useState('');
  const [brand,     setBrand]     = useState('');
  const [error,     setError]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [vaultMsg,  setVaultMsg]  = useState<string>(VAULT_MSGS[0]);
  const [hasPinSet, setHasPinSet] = useState(false);
  const [isSuper,   setIsSuper]   = useState(false);
  const [showPin,   setShowPin]   = useState(false);

  // Reset state on close
  useEffect(() => {
    if (!open) {
      setMode(defaultMode);
      setStep('email');
      setEmail('');
      setPin('');
      setName('');
      setBrand('');
      setError('');
      setIsSuper(false);
      setHasPinSet(false);
      setShowPin(false);
      setVaultMsg(VAULT_MSGS[0]);
    }
  }, [open, defaultMode]);

  // ─── SIGNIN: Step 1 — Email lookup ───────────────────────────────────────

  async function handleEmail() {
    const norm = email.trim().toLowerCase();
    if (!norm) return;

    setLoading(true);
    setError('');
    setVaultMsg(VAULT_MSGS[1]);

    try {
      const SUPER_EMAIL = process.env.NEXT_PUBLIC_SUPER_EMAIL || '';

      if (SUPER_EMAIL && norm === SUPER_EMAIL) {
        setIsSuper(true);
        setHasPinSet(true);
        setStep('pin');
        setVaultMsg('Admin access detected. Enter your PIN.');
        setLoading(false);
        return;
      }

      const res  = await fetch('/api/user-auth', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: norm, pin: '__check__' }),
      });

      const data = await res.json();

      if (data.error === 'User not found') {
        setMode('signup');
        setStep('signup-details');
        setVaultMsg(
          source === 'tv-pro'    ? 'New here? Set up your streaming account.' :
          source === 'tv-viewer' ? 'New here? Quick setup to keep watching.'  :
          'New here? Fill in your details to join the Arena.'
        );
        setLoading(false);
        return;
      }

      const pinExists = data.error !== 'No PIN set';
      setHasPinSet(pinExists);
      setStep('pin');
      setVaultMsg(pinExists
        ? 'Identity confirmed. Enter your PIN.'
        : 'Identity confirmed. Securing your session.'
      );

    } catch {
      setError('Vault connection failed. Try again.');
    }

    setLoading(false);
  }

  // ─── SIGNUP: Create account then sign in ─────────────────────────────────

  async function handleSignup() {
    const norm = email.trim().toLowerCase();
    if (!norm || !name.trim()) { setError('Name and email required.'); return; }

    setLoading(true);
    setError('');
    setVaultMsg('Creating your account...');

    try {
      const res  = await fetch('/api/signup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          email:  norm,
          name:   name.trim(),
          brand:  brand.trim() || name.trim(),
          source: source || 'organic',
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || 'Signup failed. Try again.');
        setLoading(false);
        return;
      }

      const session: VaultUser = {
        email:       norm,
        name:        name.trim(),
        brand:       brand.trim() || name.trim(),
        trialStatus: 'trial',
        role:        'user',
      };

      await completeSession(session);

    } catch {
      setError('Vault error. Try again.');
    }

    setLoading(false);
  }

  // ─── SIGNIN: Step 2 — PIN verify ─────────────────────────────────────────

  async function handlePin() {
    const norm = email.trim().toLowerCase();

    setLoading(true);
    setError('');
    setVaultMsg(VAULT_MSGS[2]);

    try {
      let session: VaultUser;

      if (isSuper || hasPinSet) {
        const res = await fetch('/api/user-auth', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ email: norm, pin }),
        });

        if (!res.ok) {
          setError('Invalid PIN. Access denied.');
          setLoading(false);
          return;
        }

        setVaultMsg(VAULT_MSGS[3]);
        const { user } = await res.json();

        session = {
          email:       user.email,
          name:        user.name        || '',
          brand:       user.brand       || '',
          trialStatus: user.trialStatus || 'team',
          role:        isSuper ? 'super' : (user.role || 'user'),
        };

      } else {
        const res  = await fetch('/api/user-auth', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ email: norm, pin: '__check__' }),
        });

        const data = await res.json();

        session = {
          email:       norm,
          name:        data.user?.name        || '',
          brand:       data.user?.brand       || '',
          trialStatus: data.user?.trialStatus || 'trial',
          role:        data.user?.role        || 'user',
        };
      }

      await completeSession(session);

    } catch {
      setError('Vault error. Try again.');
    }

    setLoading(false);
  }

  // ─── Shared session completion ────────────────────────────────────────────

  async function completeSession(session: VaultUser) {
    setVaultMsg(VAULT_MSGS[4]);

    let enriched = {
      membershipTier: 'trial',
      streakDays:     0,
      lastActiveDate: null as string | null,
      trialStatus:    session.trialStatus,
    };

    // PR #10 Change 4: surface a failed identity sync instead of silently
    // proceeding — a local-only session must not masquerade as "Access Granted".
    // (Transport/500 failures only; a sync that returns ok:true with
    // handle:null is not caught here — verification must check the keys.)
    let syncFailed = false;

    try {
      const syncRes  = await fetch('/api/session/set', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(session),
      });

      const syncData = await syncRes.json();

      if (!syncRes.ok || !syncData.ok) {
        syncFailed = true;
      } else {
        enriched = {
          membershipTier: syncData.membershipTier || 'trial',
          streakDays:     syncData.streakDays     || 0,
          lastActiveDate: syncData.lastActiveDate || null,
          trialStatus:    syncData.trialStatus    || session.trialStatus,
        };
        if (syncData.preferredLocale) setStoredLocale(syncData.preferredLocale);

        // PR #10 Change 2: write the challenger keys the office reads,
        // unconditionally overwriting any stale keys already present.
        // (No challengers/ad_signups row → syncData.handle is null: write
        // nothing here; the failure surfaces via Change 4 / verification.)
        if (syncData.handle) {
          try {
            localStorage.setItem('antcpu_session', JSON.stringify({ handle: syncData.handle, intern_id: syncData.intern_id ?? '', name: session.name, email: session.email }));
            localStorage.setItem('intern_handle', syncData.handle);
            localStorage.setItem('intern_id',     syncData.intern_id ?? '');
            localStorage.setItem('intern_email',  session.email);
          } catch {}
        }
      }
    } catch {
      syncFailed = true;
    }
      
if (syncFailed) {
  console.error('[VaultModal] /api/session/set failed — sign-in not completed.');
  setError('Session sync failed. Your sign-in was not completed — please try again.');
  setLoading(false);
  return;
}

    writeSession({ ...session, ...enriched });
    setStep('success');

    setTimeout(() => {
      onSuccess(session);
      window.location.href = resolveRedirect(session.role, redirectTo, source);
    }, 1200);
  }

  if (!open) return null;

  // ─── Styles ───────────────────────────────────────────────────────────────

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#111', border: '1px solid #222',
    borderRadius: '10px', padding: '0.85rem 1rem', color: '#fff',
    fontSize: '0.95rem', boxSizing: 'border-box',
    outline: 'none', fontFamily: 'inherit', marginBottom: '0.75rem',
  };

  const btnStyle = (active: boolean): React.CSSProperties => ({
    width: '100%', padding: '0.9rem', borderRadius: '10px', border: 'none',
    background: active ? '#f0883e' : '#1a1a1a',
    color:      active ? '#000'    : '#555',
    fontWeight: 700, fontSize: '0.95rem',
    cursor:     active ? 'pointer' : 'not-allowed',
    transition: 'background 0.2s', marginTop: '0.5rem',
  });

  const ghostBtn: React.CSSProperties = {
    width: '100%', background: 'none', border: 'none',
    color: '#333', fontSize: '0.75rem',
    marginTop: '0.5rem', cursor: 'pointer', padding: '0.25rem',
  };

  // ─── Source-derived display values ───────────────────────────────────────

  const isTVPro    = source === 'tv-pro';
  const isTVViewer = source === 'tv-viewer';
  const isTV       = isTVPro || isTVViewer;
  const tvAccent   = isTVPro ? '#f0883e' : '#0070f3';

  const headerIcon  = isTV ? (isTVPro ? '📡' : '👁') : (mode === 'signup' ? '⚡' : '🔒');
  const headerLabel = isTV
    ? (isTVPro ? 'ANTCPU TV' : 'ANTCPU TV · VIEWER')
    : (mode === 'signup' ? 'JOIN THE ARENA' : 'VAULT');

  const signupCTA =
    isTVPro    ? 'Start Streaming →' :
    isTVViewer ? 'Join & Watch →'    :
    'Join the Arena →';

  const brandPlaceholder = isTVPro
    ? 'Channel or brand name (optional)'
    : 'Brand or shop name (optional)';

  const successMsg =
    isTVPro    ? 'Studio ready. Go live!'        :
    isTVViewer ? "You're in. Enjoy the stream."  :
    mode === 'signup' ? 'Welcome to the Arena!'  :
    'Access Granted';

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, padding: '1rem',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#0a0a0a', border: '1px solid #1a1a1a',
          borderRadius: '20px', padding: '2rem',
          width: '100%', maxWidth: '360px',
          boxSizing: 'border-box', boxShadow: '0 0 60px rgba(0,0,0,0.8)',
        }}
      >

        {/* ── Header ── */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>
            {headerIcon}
          </div>
          <div style={{
            fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.1em',
            color: isTV ? tvAccent : '#fff',
          }}>
            {headerLabel}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#333', marginTop: '0.2rem', letterSpacing: '0.08em' }}>
            Secured by ANTCPU
          </div>
        </div>

        {/* ── TV context block ── */}
        {isTV && step === 'email' && (
          <div style={{
            marginBottom: '1.25rem', padding: '0.85rem 1rem',
            background: `${tvAccent}08`, border: `1px solid ${tvAccent}25`,
            borderRadius: '10px',
          }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff', marginBottom: '0.2rem' }}>
              {isTVPro ? 'Start streaming free.' : 'Join to keep watching.'}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#666', lineHeight: 1.5 }}>
              {isTVPro
                ? 'Create your account — go live in minutes. No card required.'
                : 'Free account. No card. Back in the stream in 30 seconds.'}
            </div>
          </div>
        )}

        {/* ── Mode toggle — email step only, not for tv-viewer ── */}
        {step === 'email' && !isTVViewer && (
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem' }}>
            {(['signin', 'signup'] as VaultMode[]).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex: 1, padding: '0.45rem', borderRadius: '8px', border: 'none',
                  background: mode === m ? (isTV ? tvAccent : '#f0883e') : '#111',
                  color:      mode === m ? '#000' : '#555',
                  fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                {m === 'signin' ? 'Sign In' : (isTVPro ? 'Create Account' : 'Join Arena')}
              </button>
            ))}
          </div>
        )}

        {/* ── Status bar ── */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          background: '#111', border: '1px solid #1a1a1a', borderRadius: '8px',
          padding: '0.6rem 0.9rem', marginBottom: '1.25rem',
        }}>
          <span style={{ color: '#2E7D32', fontSize: '0.6rem' }}>●</span>
          <span style={{ fontSize: '0.78rem', color: '#555' }}>{vaultMsg}</span>
        </div>

        {/* ── Step: email ── */}
        {step === 'email' && (
          <>
            <input
              type="email" inputMode="email" autoComplete="email" autoFocus
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (mode === 'signin' ? handleEmail() : setStep('signup-details'))}
              style={inputStyle}
            />
            {error && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: '0.75rem' }}>{error}</div>}
            <button
              onClick={() => mode === 'signin' ? handleEmail() : setStep('signup-details')}
              disabled={loading || !email.trim()}
              style={btnStyle(!loading && !!email.trim())}>
              {loading ? 'Scanning...' : mode === 'signin' ? 'Continue →' : 'Next →'}
            </button>
            <button onClick={onClose} style={{ ...ghostBtn, marginTop: '0.75rem' }}>
              Cancel
            </button>
          </>
        )}

        {/* ── Step: signup-details ── */}
        {step === 'signup-details' && (
          <>
            <div style={{
              fontSize: '0.78rem', color: '#555', background: '#111',
              border: '1px solid #1a1a1a', borderRadius: '8px',
              padding: '0.5rem 0.75rem', marginBottom: '1rem',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {email}
            </div>
            <input
              type="text" autoFocus
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSignup()}
              style={inputStyle}
            />
            <input
              type="text"
              placeholder={brandPlaceholder}
              value={brand}
              onChange={e => setBrand(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSignup()}
              style={inputStyle}
            />
            {error && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: '0.75rem' }}>{error}</div>}
            <button onClick={handleSignup} disabled={loading || !name.trim()} style={btnStyle(!loading && !!name.trim())}>
              {loading ? 'Creating account...' : signupCTA}
            </button>
            <button onClick={() => { setStep('email'); setError(''); }} style={ghostBtn}>
              ← Back
            </button>
          </>
        )}

        {/* ── Step: pin ── */}
        {step === 'pin' && (
          <>
            <div style={{
              fontSize: '0.78rem', color: '#555', background: '#111',
              border: '1px solid #1a1a1a', borderRadius: '8px',
              padding: '0.5rem 0.75rem', marginBottom: '1rem',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {email}
            </div>

            {hasPinSet ? (
              <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric" autoFocus
                  placeholder="••••••"
                  value={pin}
                  onChange={e => setPin(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handlePin()}
                  style={{
                    ...inputStyle, marginBottom: 0,
                    padding: '0.85rem 3rem 0.85rem 1rem',
                    letterSpacing: '0.25em', fontSize: '1.2rem', textAlign: 'center',
                  }}
                />
                <button
                  onClick={() => setShowPin(v => !v)} tabIndex={-1}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    cursor: 'pointer', color: '#444', fontSize: '1rem',
                    padding: '0.25rem', lineHeight: 1,
                  }}
                >
                  {showPin ? '🙈' : '👁️'}
                </button>
              </div>
            ) : (
              <div style={{
                fontSize: '0.8rem', color: '#555', background: '#111',
                border: '1px solid #1a1a1a', borderRadius: '8px',
                padding: '0.75rem', marginBottom: '0.75rem', lineHeight: 1.5,
              }}>
                No PIN set — Vault will secure your session automatically.
              </div>
            )}

            {error && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: '0.75rem' }}>{error}</div>}

            <button onClick={handlePin} disabled={loading || (hasPinSet && !pin.trim())} style={btnStyle(!loading && (!hasPinSet || !!pin.trim()))}>
              {loading ? 'Verifying...' : 'Unlock →'}
            </button>
            <button onClick={() => { setStep('email'); setPin(''); setError(''); setShowPin(false); }} style={ghostBtn}>
              ← Back
            </button>
          </>
        )}

        {/* ── Step: success ── */}
        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>✅</div>
            <div style={{ fontWeight: 700, color: '#fff', marginBottom: '0.4rem' }}>
              {successMsg}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#555' }}>Redirecting...</div>
          </div>
        )}

        {/* ── Footer ── */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.62rem', color: '#222', letterSpacing: '0.1em' }}>
          VAULT · ANTCPU SECURITY LAYER
        </div>

      </div>
    </div>
  );
}

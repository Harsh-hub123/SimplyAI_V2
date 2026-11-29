import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './PreviewAccess.css';

export function PreviewAccess({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [state, setState] = useState<'loading' | 'welcome' | 'ready' | 'error'>('loading');
  const [contact, setContact] = useState<string | null>('harshvmishra123@gmail.com');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const checkVersion = useRef(0);
  const [validUntil, setValidUntil] = useState<number | null>(null);
  const check = async (background = false) => {
    const version = ++checkVersion.current;
    const started = performance.now();
    if (!background) setState('loading');
    try {
      const response = await fetch('/api/preview', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (version !== checkVersion.current) return;
      setContact(result.contact || 'harshvmishra123@gmail.com');
      if (!response.ok) throw new Error(result.error);
      if (result.complete) {
        if (!Number.isFinite(result.validForMs) || result.validForMs <= 0) throw new Error('Invalid session lifetime');
        // Use the server's lifetime and a monotonic clock, not the device's wall clock.
        setValidUntil(started + result.validForMs);
        setState('ready');
      } else { setValidUntil(null); setState('welcome'); }
    } catch { if (version === checkVersion.current) { setError('We could not check your visit. Please try again.'); setState('error'); } }
  };
  // The gate survives router transitions. Ordinary navigation must not recheck it.
  useEffect(() => { void check(); return () => { checkVersion.current++; }; }, []);
  useEffect(() => {
    if (state !== 'ready' || validUntil === null) return;
    // Browser timers have a maximum delay shorter than the 30-day cookie lifetime.
    const timer = window.setTimeout(() => { void check(true); }, Math.min(2_147_000_000, Math.max(0, validUntil - performance.now())));
    return () => window.clearTimeout(timer);
  }, [state, validUntil]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true); setError('');
    try {
      const response = await fetch('/api/preview', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(form.get('email')).trim().toLowerCase(), role: form.get('role') }),
      });
      const result = await response.json();
      if (!response.ok || !result.complete) throw new Error(result.error || 'We could not save your information. Please try again.');
      await check(); // Recheck the HttpOnly session; never trust client state alone.
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Please try again.'); }
    finally { setPending(false); }
  };
  if (location.pathname === '/privacy') return <PrivacyNotice contact={contact} />;
  if (state === 'ready') return <>{children}</>;
  return <main id="main-content" className="preview-access" tabIndex={-1}>
    <section className="preview-form" aria-labelledby="welcome-heading">
      <p className="preview-wordmark"><img className="brand-logo" src="/brand/simply-ai-logo.png" width="46" height="32" alt="" />Simply <em>AI</em></p>
      <h1 id="welcome-heading">Welcome to Simply AI</h1>
      {state === 'loading' ? <p role="status">Checking your visit...</p> : state === 'error' ? <>
        <p role="alert">{error}</p><button className="cta cta-primary" onClick={() => void check()}>Try again</button>
      </> : <>
        <p>Before you explore, tell us a little about yourself.</p>
        <form onSubmit={submit} aria-busy={pending}>
          <label htmlFor="visitor-email">Email address</label>
          <input id="visitor-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required disabled={pending} />
          <fieldset disabled={pending}><legend>Which best describes you?</legend>
            {[['student', 'Student'], ['professional', 'Working professional'], ['explorer', 'Just exploring']].map(([value, label]) => <label className="visitor-option" key={value}><input type="radio" name="role" value={value} required />{label}</label>)}
          </fieldset>
          {error && <p className="preview-error" role="alert">{error}</p>}
          <button className="cta cta-primary" type="submit" disabled={pending}>{pending ? 'Saving...' : 'Explore Simply AI'}</button>
        </form>
        <p className="preview-privacy">We'll use this information to understand who's exploring Simply AI. We won't send you marketing emails without your permission.</p>
        <Link to="/privacy">Privacy notice</Link>
      </>}
    </section>
  </main>;
}

function PrivacyNotice({ contact }: { contact: string | null }) {
  return <main id="main-content" className="preview-access"><article className="preview-form">
    <h1>Preview privacy notice</h1>
    <p>We collect your email address and visitor category to understand participation in the Simply AI public preview. This does not verify that you own the email address or create a learning account.</p>
    <p>Your information is stored in our Supabase project in Singapore. We also store registration dates, the privacy notice version, and a private session record. A secure cookie remembers your visit for up to 30 days. We use short-lived, hashed network identifiers to limit abusive submissions.</p>
    <p>We intend to retain registration information for up to 12 months. You can request deletion at any time using the contact below.</p>
    <p>We do not subscribe you to marketing emails. Hosting and database providers process information to operate this preview.</p>
    {contact ? <p>To request deletion of your registration and its sessions, contact: {contact}</p> : <p>Registration is not open yet. The deletion-request contact must be confirmed before release.</p>}
    <p>Privacy notice version: preview-2026-11-29.</p>
    <Link to="/">Return to Simply AI</Link>
  </article></main>;
}

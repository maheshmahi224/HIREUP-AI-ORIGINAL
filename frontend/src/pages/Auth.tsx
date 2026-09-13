import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api, apiBase, setCsrf, type Session } from '../api/client.js';
import { BrandLogo } from '../components/BrandLogo.js';
import { Icon } from '../components/Icon.js';

export function Auth({ signup = false }: { signup?: boolean }) {
  const nav = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const sendCode = async () => {
    await api('/auth/otp/request', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
    setOtpSent(true); setInfo('Check your email for a 6-digit code.');
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setLoading(true); setError(''); setInfo('');
    try {
      if (mode === 'otp' && !otpSent) { await sendCode(); return; }
      await api(mode === 'otp' ? '/auth/otp/verify' : signup ? '/auth/register' : '/auth/login', { method: 'POST', body: JSON.stringify(mode === 'otp' ? { email: email.trim(), code } : signup ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password }) });
      client.clear();
      const session = await api<Session>('/auth/session');
      setCsrf(session.csrfToken); client.setQueryData(['session'], session);
      const from = location.state?.from;
      nav(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard', { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not sign in. Please try again.'); }
    finally { setLoading(false); }
  };
  return <div className="auth-page-container"><div className="auth-layout-grid"><aside className="auth-left-card"><BrandLogo /><div className="auth-gif-wrapper"><Icon name="sparkles" size={80} /></div><div className="auth-left-content"><p className="eyebrow">A NEW CHAPTER STARTS HERE</p><h2>Your potential deserves a great introduction.</h2><p>Thoughtful templates. A little AI assistance. A resume that tells your story.</p><span className="hero-footnote">Free to build · ₹30 per exported version</span></div></aside><div className="auth-form-card"><BrandLogo size="sm" /><p className="eyebrow" style={{ marginTop: 28 }}>{signup ? 'LET’S GET STARTED' : 'WELCOME BACK'}</p><h1 style={{ fontSize: 28 }}>{signup ? 'Make your next move.' : 'Good to see you again.'}</h1><p>{signup ? 'Create your workspace and start your first draft.' : 'Sign in to pick up where you left off.'}</p>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}{info && <div className="alert alert-success" role="status">{info}</div>}
    <form onSubmit={submit} className="create-form">
      {signup && mode === 'password' && <label>Full name<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={80} placeholder="Your name" /></label>}
      <label>Email address<input type="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setOtpSent(false); setCode(''); }} required maxLength={254} placeholder="you@example.com" /></label>
      {mode === 'password' ? <label>Password<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 12 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} required placeholder={signup ? 'At least 12 characters' : 'Your password'} /></label> : otpSent && <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} required placeholder="6-digit code" /></label>}
      {!signup && mode === 'password' && <Link to="/forgot-password" className="text-button">Forgot your password?</Link>}
      <button className="button" disabled={loading}>{loading ? 'Please wait…' : mode === 'otp' ? otpSent ? 'Verify and continue' : 'Send verification code' : signup ? 'Create my account' : 'Sign in'}<Icon name="arrow" size={17} /></button>
      {mode === 'otp' && otpSent && <button className="text-button" type="button" disabled={loading} onClick={async () => { setLoading(true); setError(''); try { await sendCode(); } catch (err) { setError(err instanceof Error ? err.message : 'Could not resend code.'); } finally { setLoading(false); } }}>Resend code</button>}
      <button type="button" className="text-button" disabled={loading} onClick={() => { setMode(mode === 'password' ? 'otp' : 'password'); setOtpSent(false); setCode(''); setInfo(''); setError(''); }}>{mode === 'password' ? 'Continue with an email code instead' : 'Use a password instead'}</button>
      <a className="button secondary" href={apiBase + '/auth/google'}>Continue with Google</a>
      <p className="form-footnote">{signup ? 'Already have an account?' : 'New to HireUp AI?'} <Link to={signup ? '/login' : '/signup'} state={location.state} className="text-button">{signup ? 'Sign in' : 'Create an account'}</Link></p>
    </form>
  </div></div></div>;
}

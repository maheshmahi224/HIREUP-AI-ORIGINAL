import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, setCsrf, type Session } from '../api/client.js';
import { BrandLogo } from './BrandLogo.js';
import { Icon, type IconName } from './Icon.js';

const navigation: Array<{ to: string; label: string; icon: IconName }> = [
  { to: '/dashboard', label: 'Overview', icon: 'home' },
  { to: '/resumes', label: 'My resumes', icon: 'file' },
  { to: '/templates', label: 'Templates', icon: 'grid' },
  { to: '/ai', label: 'AI resume builder', icon: 'sparkles' },
  { to: '/profile', label: 'Career profile', icon: 'user' },
];
export function Shell({ children, fullBleed = false }: { children: React.ReactNode; fullBleed?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState('');
  const session = useQuery({ queryKey: ['session'], queryFn: async () => {
    const result = await api<Session>('/auth/session');
    setCsrf(result.csrfToken);
    return result;
  }, retry: false, staleTime: 60_000 });
  useEffect(() => { dialog.current?.close(); }, [location.pathname]);
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); setCsrf(''); client.clear(); navigate('/'); }
    catch (error) { setLogoutError(error instanceof Error ? error.message : 'Could not sign out. Please try again.'); }
  };
  if (session.isPending) return <div className="app-loading" role="status"><BrandLogo /><span>Opening your workspace…</span></div>;
  if (session.error instanceof ApiError && session.error.status === 401) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (!session.data) return <div className="app-loading"><BrandLogo /><h1>We couldn’t open your workspace</h1><p>Check your connection and try again.</p><button className="button" onClick={() => session.refetch()}>Try again</button><Link to="/login">Back to sign in</Link></div>;
  if (fullBleed) return <>{children}</>;
  const user = session.data.user;
  const title = navigation.find(item => item.to === location.pathname)?.label || (location.pathname === '/builder' ? 'Create a resume' : 'Help & support');
  const navLinks = <>{navigation.map(item => <NavLink key={item.to} to={item.to}><Icon name={item.icon} /><span>{item.label}</span>{item.to === '/ai' && <small>AI</small>}</NavLink>)}</>;
  return <div className="app-shell">
    <a className="skip-link" href="#workspace-main">Skip to content</a>
    <aside className="app-sidebar">
      <BrandLogo to="/dashboard" />
      <Link to="/builder" className="button sidebar-create"><Icon name="plus" /> Create a resume</Link>
      <span className="nav-caption">WORKSPACE</span><nav aria-label="Main navigation">{navLinks}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><Icon name="sparkles" /><strong>Your next chapter starts here.</strong><p>Build and preview for free. Export your finished version for ₹30.</p></div>
        <NavLink className="support-link" to="/support"><Icon name="help" /> Help & support</NavLink>
        <div className="sidebar-user"><span className="user-avatar">{user.name[0]?.toUpperCase() || 'U'}</span><div><strong>{user.name}</strong><small>Personal workspace</small></div><button className="icon-button" title="Sign out" aria-label="Sign out" onClick={logout}><Icon name="logout" /></button></div>
        {logoutError && <p role="alert" className="error-text">{logoutError}</p>}
      </div>
    </aside>
    <div className="app-workspace"><header className="app-topbar"><div className="desktop-breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div><div className="mobile-brand"><BrandLogo to="/dashboard" size="sm" /></div><div className="topbar-actions"><span className="workspace-status"><i /> Your career, in progress</span><Link className="icon-button" to="/support" aria-label="Help and support"><Icon name="help" /></Link><Link className="user-avatar" to="/profile" aria-label="Your career profile">{user.name[0]?.toUpperCase() || 'U'}</Link><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => dialog.current?.showModal()}><Icon name="menu" /></button></div></header>
      <main id="workspace-main" className="app-main">{children}</main>
    </div>
    <nav className="app-bottom-nav" aria-label="Mobile navigation">{[navigation[0], navigation[1], { to: '/builder', label: 'Create', icon: 'plus' as const }, navigation[4]].map(item => <NavLink to={item.to} key={item.to}><Icon name={item.icon} /><span>{item.label}</span></NavLink>)}</nav>
    <dialog ref={dialog} className="navigation-dialog" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}><div className="section-heading"><BrandLogo to="/dashboard" /><button className="icon-button" aria-label="Close navigation" onClick={() => dialog.current?.close()}><Icon name="close" /></button></div><nav aria-label="More navigation">{navLinks}<NavLink to="/support"><Icon name="help" /> Help & support</NavLink></nav><button className="button secondary" onClick={logout}>Sign out</button>{logoutError && <p role="alert">{logoutError}</p>}</dialog>
  </div>;
}

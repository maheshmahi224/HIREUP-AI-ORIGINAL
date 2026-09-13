import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Resume, type Session } from '../api/client.js';
import { Shell } from '../components/Shell.js';
import { Icon } from '../components/Icon.js';
import { ResumeCard } from '../components/ResumeCard.js';
import { TemplatePreview } from '../components/TemplatePreview.js';

export function Dashboard() {
  const client = useQueryClient();
  const session = client.getQueryData<Session>(['session']);
  const query = useQuery({ queryKey: ['resumes'], queryFn: () => api<{ resumes: Resume[] }>('/resumes') });
  const resumes = query.data?.resumes || [];
  return <Shell><div className="page-container">
    <div className="page-heading"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h1>Welcome{session?.user.name ? ', ' + session.user.name.split(' ')[0] : ' back'}.</h1><p>Big ambitions. A clear next step. Let’s make your experience stand out.</p></div><Link className="button" to="/builder"><Icon name="plus" /> Create a resume</Link></div>
    <section className="dashboard-hero"><div className="dashboard-hero-copy"><span className="hero-chip"><Icon name="sparkles" size={16} /> A LITTLE AI. A LOT OF YOU.</span><h2>Your experience.<br /><em>Beautifully told.</em></h2><p>Turn your career notes into a polished first draft, then shape every detail with an editor that puts you in control.</p><Link to="/ai" className="button">Build with AI <Icon name="arrow" size={18} /></Link><span className="hero-footnote">Free to build and preview · ₹30 per exported version</span></div><div className="dashboard-hero-art"><div className="hero-orbit" /><TemplatePreview templateId="quiet-blue" /><span className="floating-label"><Icon name="check" size={17} /> Made for your next opportunity</span></div></section>
    <div className="workflow-links">{[{ n: '01', title: 'Start with your story', text: 'Add your details once. Reuse them.', icon: 'user' as const, to: '/profile' }, { n: '02', title: 'Find your style', text: 'Explore our template collection.', icon: 'grid' as const, to: '/templates' }, { n: '03', title: 'Make every word count', text: 'Write, review, and refine with AI.', icon: 'sparkles' as const, to: resumes[0] ? '/editor/' + resumes[0]._id + '?tab=ai' : '/ai' }].map(item => <Link key={item.n} to={item.to}><span className="workflow-icon"><Icon name={item.icon} /></span><div><h3>{item.title}</h3><p>{item.text}</p></div><Icon name="arrow" size={17} /></Link>)}</div>
    <div className="dashboard-columns"><section><div className="section-heading"><div><h2>Your recent resumes</h2><p>Pick up where you left off.</p></div><Link className="text-button" to="/resumes">View all <Icon name="arrow" size={16} /></Link></div>
      {query.isPending ? <div className="loading-panel" role="status">Loading your resumes…</div> : query.isError ? <div className="empty-panel" role="alert"><h3>Couldn’t load your resumes</h3><p>{query.error.message}</p><button className="button secondary" onClick={() => query.refetch()}>Try again</button></div> : resumes.length ? <div className="document-grid">{resumes.slice(0, 2).map(r => <ResumeCard key={r._id} resume={r} />)}</div> : <div className="first-resume"><span className="empty-icon"><Icon name="file" size={28} /></span><h3>Your best work starts with a first draft.</h3><p>Create your first resume and keep every version together here.</p><Link to="/builder" className="button secondary"><Icon name="plus" size={17} /> Create your first resume</Link></div>}
    </section><aside className="career-tip"><span className="subtle-label">THE CAREER EDIT</span><Icon name="target" size={30} /><h3>Show the impact.<br />Tell the story.</h3><p>Strong bullet points connect what you did to what changed. Include real outcomes, scale, or numbers where you have them.</p><div className="tip-example"><small>TRY THIS STRUCTURE</small><p>Action + what you worked on + the result</p></div><Link to={resumes[0] ? '/editor/' + resumes[0]._id + '?tab=overview' : '/builder'}>Review your resume <Icon name="arrow" size={16} /></Link></aside></div>
    <div className="workspace-footer"><span>Built around your potential.</span><Link to="/support">Need a hand? We’re here to help <Icon name="arrow" size={14} /></Link></div>
  </div></Shell>;
}

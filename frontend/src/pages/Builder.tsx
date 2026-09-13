import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Resume, type ProfileData } from '../api/client.js';
import { Shell } from '../components/Shell.js';
import { Icon } from '../components/Icon.js';
import { TemplatePreview } from '../components/TemplatePreview.js';
import { TEMPLATES_META } from '../../../templates/index.js';

export function Builder() {
  const nav = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState(TEMPLATES_META.some(t => t.id === params.get('template')) ? params.get('template')! : 'classic');
  const [useProfile, setUseProfile] = useState(true);
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<{ profile: ProfileData | null }>('/profile') });
  const create = useMutation({
    mutationFn: () => api<{ resume: Resume }>('/resumes', { method: 'POST', body: JSON.stringify({
      title: title.trim(), templateId,
      content: { ...(useProfile ? profile.data?.profile?.sections : {}), personal: { ...(useProfile ? profile.data?.profile?.personal : {}), ...(name.trim() ? { name: name.trim() } : {}) }, summary: '' },
    }) }),
    onSuccess: (res) => { client.invalidateQueries({ queryKey: ['resumes'] }); nav('/editor/' + res.resume._id); },
  });
  return <Shell><div className="page-container create-page"><div className="page-heading"><div><p className="eyebrow">LET’S BUILD YOUR NEXT CHAPTER</p><h1>How would you like to start?</h1><p>Bring your experience. We’ll help you give it the right structure.</p></div></div>
    <div className="creation-methods"><Link to="/ai" className="creation-method"><span className="workflow-icon"><Icon name="sparkles" /></span><div><strong>Start with AI</strong><p>Turn career notes into a first draft.</p></div><Icon name="arrow" /></Link><div className="creation-method selected"><span className="workflow-icon"><Icon name="file" /></span><div><strong>Build step by step</strong><p>A guided editor. Every detail in your hands.</p></div><Icon name="check" /></div></div>
    <div className="create-grid"><form className="surface create-form" onSubmit={e => { e.preventDefault(); if (title.trim()) create.mutate(); }}><span className="subtle-label">START WITH THE ESSENTIALS</span><h2>Make room for your story.</h2><label htmlFor="resume-title">Resume name <span className="field-hint">Only visible to you</span></label><input id="resume-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={100} required placeholder="e.g. Product Designer · September 2026" /><label htmlFor="full-name">Your full name</label><input id="full-name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder={useProfile ? profile.data?.profile?.personal.name || 'Your name' : 'Your name'} />
      <label htmlFor="template-choice">Choose a template</label><select id="template-choice" value={templateId} onChange={e => setTemplateId(e.target.value)}>{TEMPLATES_META.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <label className="checkbox-line"><input type="checkbox" checked={useProfile} onChange={e => setUseProfile(e.target.checked)} />Start with my saved career profile</label>
      {profile.isError && useProfile && <p className="error-text" role="alert">Couldn’t load your profile. <button type="button" className="text-button" onClick={() => profile.refetch()}>Retry</button> or uncheck this option to start fresh.</p>}
      {create.error && <p role="alert" className="alert alert-danger">{create.error.message}</p>}
      <button className="button" disabled={create.isPending || !title.trim() || (useProfile && (profile.isPending || profile.isError))}>{create.isPending ? 'Creating your draft…' : 'Continue to editor'}<Icon name="arrow" /></button><p className="form-footnote">You can change your template anytime. Build and preview for free.</p>
    </form><aside className="creation-preview"><div className="section-heading"><span className="subtle-label">YOUR STARTING CANVAS</span><span className="status-chip">Sample preview</span></div><TemplatePreview templateId={templateId} /><div className="preview-caption"><h3>{TEMPLATES_META.find(t => t.id === templateId)?.name}</h3><p>{TEMPLATES_META.find(t => t.id === templateId)?.description}</p></div></aside></div>
  </div></Shell>;
}

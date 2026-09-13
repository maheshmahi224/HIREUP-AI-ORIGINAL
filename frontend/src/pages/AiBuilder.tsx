import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type ExtractedData, type Resume } from '../api/client.js';
import { Shell } from '../components/Shell.js';
import { Icon } from '../components/Icon.js';
import { TEMPLATES_META } from '../../../templates/index.js';

export function AiBuilder() {
  const nav = useNavigate();
  const client = useQueryClient();
  const [rawText, setRawText] = useState('');
  const [title, setTitle] = useState('My AI resume');
  const [templateId, setTemplateId] = useState('classic');
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const extract = useMutation({ mutationFn: () => api<{ extracted: ExtractedData }>('/ai/extract', { method: 'POST', body: JSON.stringify({ rawInput: rawText }) }), onSuccess: res => setExtracted(res.extracted) });
  const save = useMutation({
    mutationFn: () => {
      if (!extracted) throw new Error('Generate a draft first.');
      const { missingFields, ...content } = extracted;
      return api<{ resume: Resume }>('/resumes', { method: 'POST', body: JSON.stringify({ title: title.trim(), templateId, content: {
        ...content,
        experience: [...(content.experience || []), ...(content.internships || [])], internships: [],
        certifications: (content.certifications || []).map(name => typeof name === 'string' ? { name } : name),
        awards: [...(content.awards || []).map(title => typeof title === 'string' ? { title } : title), ...(content.achievements || []).map(title => ({ title }))], achievements: [],
      } }) });
    }, onSuccess: res => { client.invalidateQueries({ queryKey: ['resumes'] }); nav('/editor/' + res.resume._id); },
  });
  return <Shell><div className="page-container create-page"><div className="page-heading"><div><p className="eyebrow">YOUR EXPERIENCE, WITH A LITTLE ASSISTANCE</p><h1>Start with your story.</h1><p>Notes, an old resume, or a few paragraphs. Give AI the facts to work with.</p></div><Link to="/builder" className="button secondary">Build manually</Link></div>
    <ol className="creation-steps"><li className={!extracted ? 'current' : 'complete'}><span>1</span> Add your experience</li><li className={extracted ? 'current' : ''}><span>2</span> Review your draft</li><li><span>3</span> Make it yours</li></ol>
    <div className="ai-create-grid"><section className="surface create-form">
      {!extracted ? <><div className="section-heading"><h2>A first draft starts here.</h2><span className="ai-pill"><Icon name="sparkles" size={14} /> AI assisted</span></div><label htmlFor="career-notes">Your career notes</label><textarea id="career-notes" rows={12} maxLength={10000} value={rawText} onChange={e => setRawText(e.target.value)} placeholder="Include your name, contact information, education, work or internships, projects, and skills. Paste the text of an existing resume here too." /><div className="section-heading"><small>{rawText.length.toLocaleString()} / 10,000 characters</small><small>At least 10 characters</small></div>{extract.error && <div role="alert" className="alert alert-danger">{extract.error.message}</div>}<button className="button" disabled={extract.isPending || rawText.trim().length < 10} onClick={() => extract.mutate()}><Icon name="sparkles" />{extract.isPending ? 'Structuring your experience…' : 'Generate my first draft'}</button><p className="form-footnote">Your notes are sent to our AI providers to generate this draft. Review every detail before using it.</p></> : <><div className="section-heading"><h2>Review before you continue.</h2><button className="text-button" onClick={() => setExtracted(null)}>Edit notes</button></div>
      {!!extracted.missingFields?.length && <div className="alert alert-warning"><strong>A few details need your attention</strong><ul>{extracted.missingFields.map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
      <label htmlFor="ai-title">Resume name</label><input id="ai-title" value={title} maxLength={100} onChange={e => setTitle(e.target.value)} />
      <div className="form-grid"><label>Name<input value={extracted.personal.name || ''} onChange={e => setExtracted({ ...extracted, personal: { ...extracted.personal, name: e.target.value } })} /></label><label>Email<input type="email" value={extracted.personal.email || ''} onChange={e => setExtracted({ ...extracted, personal: { ...extracted.personal, email: e.target.value } })} /></label></div>
      <label>Professional summary<textarea rows={4} value={extracted.summary || ''} onChange={e => setExtracted({ ...extracted, summary: e.target.value })} /></label>
      <label>Template<select value={templateId} onChange={e => setTemplateId(e.target.value)}>{TEMPLATES_META.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <div className="extracted-sections">{(['education', 'experience', 'internships', 'projects', 'skills', 'certifications', 'awards', 'achievements', 'languages'] as const).map(key => <details key={key}><summary>{key.charAt(0).toUpperCase() + key.slice(1)} <span>{extracted[key]?.length || 0} entries</span></summary>{extracted[key]?.length ? <ul>{extracted[key].map((item, i) => <li key={i}>{typeof item === 'string' ? item : Object.entries(item).filter(([, v]) => v).map(([k, v]) => k + ': ' + (Array.isArray(v) ? v.join('; ') : v)).join(' · ')}</li>)}</ul> : <p>No entries provided. Add these in the editor.</p>}</details>)}</div>
      {save.error && <div className="alert alert-danger" role="alert">{save.error.message}</div>}<button className="button" disabled={save.isPending || !title.trim()} onClick={() => save.mutate()}>{save.isPending ? 'Saving your draft…' : 'Continue to editor'}<Icon name="arrow" /></button><p className="form-footnote">Internships appear with work experience. Achievements appear with awards. All entries remain editable.</p></>}
    </section><aside className="ai-guidance"><span className="workflow-icon"><Icon name="sparkles" size={24} /></span><h2>Your story is the source.</h2><p>You don’t need perfect sentences. A few specific details make a better first draft.</p>{[['The essentials', 'Name, email, location, and the role you’re looking for.'], ['Your experience', 'Roles, companies, dates, and what you actually accomplished.'], ['Your strengths', 'Education, projects, skills, and certifications.']].map(([h, p], i) => <div className="guidance-item" key={h}><span>0{i + 1}</span><div><h3>{h}</h3><p>{p}</p></div></div>)}<div className="tip-example"><strong>Keep it grounded.</strong><p>Use real achievements and numbers. AI can make mistakes; you have the final say.</p></div></aside></div>
  </div></Shell>;
}

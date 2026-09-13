import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Resume } from '../api/client.js';
import { Shell } from '../components/Shell.js';
import { ResumeCard } from '../components/ResumeCard.js';
import { Icon } from '../components/Icon.js';

export function Resumes() {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('updated');
  const query = useQuery({ queryKey: ['resumes'], queryFn: () => api<{ resumes: Resume[] }>('/resumes') });
  const duplicate = useMutation({ mutationFn: (id: string) => api('/resumes/' + id + '/duplicate', { method: 'POST' }), onSuccess: () => client.invalidateQueries({ queryKey: ['resumes'] }) });
  const remove = useMutation({ mutationFn: (id: string) => api('/resumes/' + id, { method: 'DELETE' }), onSuccess: () => client.invalidateQueries({ queryKey: ['resumes'] }) });
  const resumes = [...(query.data?.resumes || [])].filter(r => (r.title + ' ' + r.templateId).toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return <Shell><div className="page-container"><div className="page-heading"><div><p className="eyebrow">YOUR APPLICATION TOOLKIT</p><h1>Every version. One place.</h1><p>Keep a focused resume for each opportunity. Duplicate a draft to make it your own.</p></div><Link to="/builder" className="button"><Icon name="plus" /> Create a resume</Link></div>
    <div className="library-toolbar"><label className="search-field"><Icon name="search" /><input aria-label="Search resumes" placeholder="Search your resumes…" value={search} onChange={e => setSearch(e.target.value)} /></label><select aria-label="Sort resumes" value={sort} onChange={e => setSort(e.target.value)}><option value="updated">Last edited</option><option value="title">Name A–Z</option></select></div>
    {(duplicate.error || remove.error) && <div role="alert" className="alert alert-danger">{duplicate.error?.message || remove.error?.message}</div>}
    {query.isPending ? <div className="loading-panel" role="status">Loading your resumes…</div> : query.isError ? <div className="empty-panel" role="alert"><h2>Couldn’t load your resumes</h2><p>{query.error.message}</p><button className="button secondary" onClick={() => query.refetch()}>Try again</button></div> : resumes.length ? <div className="document-grid library-grid">{resumes.map(r => <ResumeCard key={r._id} resume={r} actions={<div className="document-actions"><button className="icon-button" aria-label={'Duplicate ' + r.title} disabled={duplicate.isPending} onClick={() => duplicate.mutate(r._id)}><Icon name="copy" size={17} /></button><button className="icon-button danger-text" aria-label={'Delete ' + r.title} disabled={remove.isPending} onClick={() => { if (confirm('Delete “' + r.title + '”? This cannot be undone.')) remove.mutate(r._id); }}><Icon name="trash" size={17} /></button></div>} />)}</div> : <div className="empty-panel"><span className="empty-icon"><Icon name="file" size={32} /></span><h2>{search ? 'No matching resumes' : 'Your next opportunity starts here.'}</h2><p>{search ? 'Try a different name or clear your search.' : 'Create a first draft, then refine it with templates and AI tools.'}</p>{search ? <button className="button secondary" onClick={() => setSearch('')}>Clear search</button> : <Link className="button" to="/builder">Create a resume <Icon name="arrow" /></Link>}</div>}
  </div></Shell>;
}

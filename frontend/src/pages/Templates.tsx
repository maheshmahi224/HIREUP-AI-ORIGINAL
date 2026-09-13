import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shell } from '../components/Shell.js';
import { TemplatePreview } from '../components/TemplatePreview.js';
import { Icon } from '../components/Icon.js';
import { TEMPLATES_META } from '../../../templates/index.js';

export function Templates() {
  const [search, setSearch] = useState('');
  const templates = TEMPLATES_META.filter(t => (t.name + ' ' + t.description).toLowerCase().includes(search.toLowerCase()));
  return <Shell><div className="page-container"><div className="page-heading"><div><p className="eyebrow">MAKE A STRONG FIRST IMPRESSION</p><h1>A layout for your next chapter.</h1><p>Start with a considered design. Make it yours in the editor.</p></div><span className="status-chip">{TEMPLATES_META.length} templates</span></div>
    <div className="library-toolbar"><label className="search-field"><Icon name="search" /><input aria-label="Search templates" placeholder="Search by name or style…" value={search} onChange={e => setSearch(e.target.value)} /></label><p>Sample content · All templates included</p></div>
    <div className="template-library">{templates.map(t => <article className="template-tile" key={t.id}><Link to={'/builder?template=' + t.id} aria-label={'Use ' + t.name}><TemplatePreview templateId={t.id} /></Link><div className="template-tile-body"><div className="section-heading"><h3>{t.name}</h3><Link className="icon-button" to={'/builder?template=' + t.id} aria-label={'Use ' + t.name}><Icon name="arrow" /></Link></div><p>{t.description}</p></div></article>)}</div>
    {!templates.length && <div className="empty-panel"><h2>No matching templates</h2><button className="button secondary" onClick={() => setSearch('')}>Clear search</button></div>}
  </div></Shell>;
}

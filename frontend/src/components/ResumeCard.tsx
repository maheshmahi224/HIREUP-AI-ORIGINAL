import React from 'react';
import { Link } from 'react-router-dom';
import { type Resume } from '../api/client.js';
import { Icon } from './Icon.js';
import { TEMPLATES_META } from '../../../templates/index.js';

export function ResumeCard({ resume, actions }: { resume: Resume; actions?: React.ReactNode }) {
  const date = new Date(resume.updatedAt);
  return <article className="document-card">
    <Link to={'/editor/' + resume._id} className="document-cover" aria-label={'Edit ' + resume.title}>
      <div className="document-symbol"><Icon name="file" size={42} /><span>{TEMPLATES_META.find(t => t.id === resume.templateId)?.name || resume.templateId}</span></div>
      <span className="document-open">Continue editing <Icon name="arrow" size={16} /></span>
    </Link>
    <div className="document-details"><div className="section-heading"><span className="subtle-label">RESUME</span>{actions}</div><h3><Link to={'/editor/' + resume._id}>{resume.title}</Link></h3><p>Edited {Number.isNaN(date.getTime()) ? 'recently' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p><span className="status-chip">{resume.downloadCount > 0 ? resume.downloadCount + ' exports' : 'Draft'}<span> · </span>{resume.paymentState === 'paid' ? 'Previously purchased' : 'Free preview'}</span></div>
  </article>;
}

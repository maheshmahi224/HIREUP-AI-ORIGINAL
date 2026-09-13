import React, { useState } from 'react';
import { assessResume, matchJobKeywords } from '../lib/resumeQuality.js';
import { Icon } from './Icon.js';

export function ResumeReview({ data }: { data: Record<string, any> }) {
  const [description, setDescription] = useState('');
  const quality = assessResume(data);
  const match = matchJobKeywords(data, description);
  return <><div className="v2-overview-banner"><span>Resume content checklist</span><strong className="v2-score-val">{quality.score}<small style={{ fontSize: 14 }}> / 100</small></strong><div className="v2-score-track"><div className="v2-score-bar" style={{ width: quality.score + '%' }} /></div><p className="quality-note">A weighted checklist of content you’ve added. This is not an ATS score or a prediction of hiring success.</p></div>
    <div className="quality-checks">{quality.checks.map(check => <div className="quality-check" key={check.label}><span><Icon name={check.passed ? 'check' : 'plus'} size={16} /></span><div><strong>{check.label} <small>· {check.passed ? check.points : 0}/{check.points}</small></strong>{!check.passed && <p>{check.advice}</p>}</div></div>)}</div>
    <div className="surface" style={{ padding: 18 }}><h3>Target a specific opportunity</h3><p className="quality-note">Paste a job description to compare its keywords with your resume. This check runs on your device.</p><label>Job description<textarea rows={6} value={description} maxLength={10000} onChange={e => setDescription(e.target.value)} placeholder="Paste the responsibilities and requirements…" /></label>
    {description.trim() && <>{match.score === null ? <p>No meaningful keywords found. Try adding the role’s requirements.</p> : <><strong>{match.score}% keyword coverage</strong><p className="quality-note">{match.matched.length} of {match.terms.length} selected keywords found. Exact word matching uses up to 30 frequent terms after removing common words; it does not understand synonyms or judge qualifications.</p><div className="keyword-tags">{match.terms.map(term => <span className={match.matched.includes(term) ? 'matched' : ''} key={term}>{match.matched.includes(term) ? '✓ ' : '+ '}{term}</span>)}</div><p className="quality-note">Add missing terms only when they accurately describe your experience.</p></>}</>}
    </div></>;
}

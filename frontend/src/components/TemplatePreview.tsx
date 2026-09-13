import React from 'react';
import { ResumeRenderer, type ResumeData } from '../../../templates/index.js';

export const sampleResume: ResumeData = {
  personal: { name: 'Alex Morgan', jobTitle: 'Product Designer', email: 'alex@example.com', phone: '+91 98765 43210', location: 'Bengaluru, India', website: 'alexmorgan.design' },
  summary: 'Product designer who turns complex problems into thoughtful, accessible experiences. Experienced in research, interface design, and working with engineering teams to bring useful products to life.',
  experience: [{ company: 'Studio North', role: 'Product Designer', startDate: '2023', endDate: 'Present', highlights: ['Redesigned the onboarding experience, reducing setup time by 30%.', 'Built a shared design system used across 4 product teams.', 'Partnered with engineers to deliver accessible mobile experiences.'] }, { company: 'Forma Labs', role: 'Design Intern', startDate: '2022', endDate: '2023', highlights: ['Conducted user interviews and translated findings into product improvements.', 'Designed and tested interactive prototypes for a customer portal.'] }],
  education: [{ institution: 'National Institute of Design', degree: 'Bachelor of Design', startDate: '2018', endDate: '2022' }],
  projects: [{ name: 'Everyday Finance', description: 'A personal finance experience that helps young professionals make sense of their spending.', technologies: ['Figma', 'Research', 'Prototyping'] }],
  skills: ['Product design', 'User research', 'Figma', 'Design systems', 'Prototyping', 'Accessibility'],
};
export function TemplatePreview({ templateId = 'classic', data = sampleResume }: { templateId?: string; data?: ResumeData }) {
  return <div className="template-preview" aria-hidden="true"><div className="template-preview-paper"><ResumeRenderer templateId={templateId} data={data} /></div></div>;
}

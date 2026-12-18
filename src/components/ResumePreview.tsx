import React from 'react';
import type { TailoredResume } from '../types/resume';
import { normalizeUrl } from '../lib/exporters/textSanitizer';

interface ResumePreviewProps {
  resume: TailoredResume;
  scale?: number;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({ resume, scale = 1 }) => {
  const c = resume.contact;
  const includedExp = resume.experiences.filter((e) => e.included);
  const includedProj = resume.projects.filter((p) => p.included);

  const contactItems: React.ReactNode[] = [];
  if (c.location) contactItems.push(<span key="loc">{c.location}</span>);
  if (c.phone) contactItems.push(<span key="phone">{c.phone}</span>);
  if (c.email) {
    contactItems.push(
      <a key="email" href={`mailto:${c.email}`}>
        {c.email}
      </a>
    );
  }
  if (c.linkedin) {
    contactItems.push(
      <a key="li" href={normalizeUrl(c.linkedin)} target="_blank" rel="noreferrer">
        {c.linkedin.replace(/^https?:\/\/(www\.)?/i, '')}
      </a>
    );
  }
  if (c.github) {
    contactItems.push(
      <a key="gh" href={normalizeUrl(c.github)} target="_blank" rel="noreferrer">
        {c.github.replace(/^https?:\/\/(www\.)?/i, '')}
      </a>
    );
  }
  if (c.website) {
    contactItems.push(
      <a key="web" href={normalizeUrl(c.website)} target="_blank" rel="noreferrer">
        {c.website.replace(/^https?:\/\/(www\.)?/i, '')}
      </a>
    );
  }

  const sheet = (
    <div className={`resume-sheet theme-${resume.template}`}>
      <header>
        <h1>{c.name || 'Candidate Name'}</h1>
        {c.headline && <div className="resume-headline">{c.headline}</div>}
        {contactItems.length > 0 && (
          <div className="resume-contact">
            {contactItems.map((node, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span style={{ margin: '0 6px', color: '#9ca3af' }}>|</span>}
                {node}
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      {resume.summary && (
        <section>
          <h2>Summary</h2>
          <p className="resume-summary">{resume.summary}</p>
        </section>
      )}

      {includedExp.length > 0 && (
        <section>
          <h2>Experience</h2>
          {includedExp.map((exp) => (
            <div className="resume-entry" key={exp.id}>
              <div className="resume-row">
                <span className="resume-role">{exp.role}</span>
                <span className="resume-date">
                  {[exp.startDate, exp.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              <div className="resume-subrow">
                <span>{exp.company}</span>
                <span>{exp.location}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul>
                  {exp.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {includedProj.length > 0 && (
        <section>
          <h2>Projects</h2>
          {includedProj.map((proj) => (
            <div className="resume-entry" key={proj.id}>
              <div className="resume-row">
                <span className="resume-role">
                  {proj.name}
                  {proj.subtitle && (
                    <span style={{ fontWeight: 400, fontStyle: 'italic', color: '#4b5563' }}>
                      {' '}
                      | {proj.subtitle}
                    </span>
                  )}
                </span>
                <span className="resume-date">
                  {proj.url ? (
                    <a
                      href={normalizeUrl(proj.url)}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: '#1f2937', textDecoration: 'underline' }}
                    >
                      Link
                    </a>
                  ) : (
                    proj.date
                  )}
                </span>
              </div>
              {proj.bullets.length > 0 && (
                <ul>
                  {proj.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {resume.skillGroups.length > 0 && (
        <section>
          <h2>Technical Skills</h2>
          {resume.skillGroups.map((g, idx) => (
            <div className="resume-skill-line" key={idx}>
              <strong>{g.category}:</strong> {g.items.join(', ')}
            </div>
          ))}
        </section>
      )}

      {resume.education.length > 0 && (
        <section>
          <h2>Education</h2>
          {resume.education.map((edu) => (
            <div className="resume-entry" key={edu.id} style={{ marginBottom: '3px' }}>
              <div className="resume-row">
                <span className="resume-role">{edu.institution || edu.degree}</span>
                <span className="resume-date">{edu.location}</span>
              </div>
              <div className="resume-subrow">
                <span>
                  {edu.degree}
                  {edu.gpa ? ` (${edu.gpa})` : ''}
                </span>
                <span>{edu.date}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {(resume.certifications.length > 0 || resume.awards.length > 0) && (
        <section>
          <h2>Certifications &amp; Achievements</h2>
          <ul>
            {resume.certifications.map((cert, i) => (
              <li key={`c-${i}`}>
                <strong>{cert.name}</strong>
                {cert.issuer ? ` — ${cert.issuer}` : ''}
                {cert.date ? ` (${cert.date})` : ''}
              </li>
            ))}
            {resume.awards.map((award, i) => (
              <li key={`a-${i}`}>{award}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );

  if (scale === 1) {
    return sheet;
  }

  return (
    <div
      style={{
        width: `${8.5 * 96 * scale}px`,
        minHeight: `${11 * 96 * scale}px`,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: '8.5in',
        }}
      >
        {sheet}
      </div>
    </div>
  );
};

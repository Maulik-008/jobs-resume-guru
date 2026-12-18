import JSZip from 'jszip';
import type { TailoredResume } from '../../types/resume';
import { escapeXml } from './textSanitizer';

function paragraph(runsXml: string, propsXml = ''): string {
  return `<w:p>${propsXml ? `<w:pPr>${propsXml}</w:pPr>` : ''}${runsXml}</w:p>`;
}

function run(text: string, opts: { bold?: boolean; italic?: boolean; sizeHalfPt?: number; color?: string } = {}): string {
  const rPr: string[] = [];
  if (opts.bold) rPr.push('<w:b/>');
  if (opts.italic) rPr.push('<w:i/>');
  if (opts.sizeHalfPt) rPr.push(`<w:sz w:val="${opts.sizeHalfPt}"/><w:szCs w:val="${opts.sizeHalfPt}"/>`);
  if (opts.color) rPr.push(`<w:color w:val="${opts.color}"/>`);
  return `<w:r>${rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : ''}<w:t xml:space="preserve">${escapeXml(
    text
  )}</w:t></w:r>`;
}

function sectionHeading(title: string): string {
  return paragraph(
    run(title.toUpperCase(), { bold: true, sizeHalfPt: 22, color: '1E3A8A' }),
    '<w:spacing w:before="140" w:after="50"/><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="1E3A8A"/></w:pBdr>'
  );
}

function bulletParagraph(text: string): string {
  return paragraph(
    run(`•  ${text}`, { sizeHalfPt: 20, color: '111827' }),
    '<w:ind w:left="280" w:hanging="160"/><w:spacing w:before="20" w:after="30"/>'
  );
}

export async function generateDocxArrayBuffer(resume: TailoredResume): Promise<ArrayBuffer> {
  const bytes = await buildDocxZip(resume).generateAsync({ type: 'uint8array' });
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function generateDocxBlob(resume: TailoredResume): Promise<Blob> {
  return buildDocxZip(resume).generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function buildDocxZip(resume: TailoredResume): JSZip {
  const bodyParts: string[] = [];
  const c = resume.contact;

  // Name header
  bodyParts.push(
    paragraph(
      run(c.name, { bold: true, sizeHalfPt: 36, color: '0F172A' }),
      '<w:jc w:val="center"/><w:spacing w:after="40"/>'
    )
  );
  if (c.headline) {
    bodyParts.push(
      paragraph(
        run(c.headline, { italic: true, sizeHalfPt: 20, color: '475569' }),
        '<w:jc w:val="center"/><w:spacing w:after="40"/>'
      )
    );
  }
  const contactItems = [c.location, c.email, c.phone, c.linkedin, c.github, c.website].filter(Boolean);
  if (contactItems.length > 0) {
    bodyParts.push(
      paragraph(
        run(contactItems.join('  |  '), { sizeHalfPt: 18, color: '334155' }),
        '<w:jc w:val="center"/><w:spacing w:after="100"/>'
      )
    );
  }

  if (resume.summary) {
    bodyParts.push(sectionHeading('Summary'));
    bodyParts.push(
      paragraph(run(resume.summary, { sizeHalfPt: 20, color: '111827' }), '<w:spacing w:after="60"/>')
    );
  }

  const includedExp = resume.experiences.filter((e) => e.included);
  if (includedExp.length > 0) {
    bodyParts.push(sectionHeading('Experience'));
    for (const exp of includedExp) {
      const dateStr = [exp.startDate, exp.endDate].filter(Boolean).join(' – ');
      const headerRight = [dateStr, exp.location].filter(Boolean).join(' | ');
      bodyParts.push(
        paragraph(
          run(exp.role, { bold: true, sizeHalfPt: 21, color: '0F172A' }) +
            (exp.company ? run(` — ${exp.company}`, { italic: true, sizeHalfPt: 20, color: '334155' }) : '') +
            (headerRight ? run(`   (${headerRight})`, { sizeHalfPt: 18, color: '475569' }) : ''),
          '<w:spacing w:before="80" w:after="30"/>'
        )
      );
      for (const b of exp.bullets) {
        bodyParts.push(bulletParagraph(b));
      }
    }
  }

  const includedProj = resume.projects.filter((p) => p.included);
  if (includedProj.length > 0) {
    bodyParts.push(sectionHeading('Projects'));
    for (const proj of includedProj) {
      bodyParts.push(
        paragraph(
          run(proj.name, { bold: true, sizeHalfPt: 21, color: '0F172A' }) +
            (proj.subtitle ? run(` | ${proj.subtitle}`, { italic: true, sizeHalfPt: 19, color: '475569' }) : ''),
          '<w:spacing w:before="80" w:after="30"/>'
        )
      );
      for (const b of proj.bullets) {
        bodyParts.push(bulletParagraph(b));
      }
    }
  }

  if (resume.skillGroups.length > 0) {
    bodyParts.push(sectionHeading('Technical Skills'));
    for (const group of resume.skillGroups) {
      bodyParts.push(
        paragraph(
          run(`${group.category}: `, { bold: true, sizeHalfPt: 20, color: '0F172A' }) +
            run(group.items.join(', '), { sizeHalfPt: 20, color: '111827' }),
          '<w:spacing w:before="20" w:after="30"/>'
        )
      );
    }
  }

  if (resume.education.length > 0) {
    bodyParts.push(sectionHeading('Education'));
    for (const edu of resume.education) {
      const details = [edu.degree, edu.date, edu.gpa].filter(Boolean).join(' | ');
      bodyParts.push(
        paragraph(
          run(edu.institution || edu.degree, { bold: true, sizeHalfPt: 20, color: '0F172A' }) +
            (details ? run(` — ${details}`, { sizeHalfPt: 19, color: '334155' }) : ''),
          '<w:spacing w:before="40" w:after="30"/>'
        )
      );
    }
  }

  if (resume.certifications.length > 0 || resume.awards.length > 0) {
    bodyParts.push(sectionHeading('Certifications & Achievements'));
    for (const cert of resume.certifications) {
      const text = [cert.name, cert.issuer, cert.date].filter(Boolean).join(' — ');
      bodyParts.push(bulletParagraph(text));
    }
    for (const award of resume.awards) {
      bodyParts.push(bulletParagraph(award));
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="720" w:right="792" w:bottom="720" w:left="792" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', rootRelsXml);
  zip.file('word/document.xml', documentXml);

  return zip;
}

import JSZip from 'jszip';

export interface ParsedDocument {
  text: string;
  pdfBase64?: string;
  sourceType: 'text' | 'pdf' | 'docx' | 'pptx' | 'markdown';
}

const ALLOWED_EXTENSIONS = new Set(['txt', 'md', 'markdown', 'docx', 'pptx', 'pdf']);

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function stripXmlTagsPreserveBreaks(xml: string): string {
  const withParagraphs = xml
    .replace(/<\/(w:p|a:p|w:tr|a:tr|p|div|li|h[1-6])>/gi, '\n')
    .replace(/<(w:tab|a:tab)[^>]*\/>/gi, '  ');
  const plain = withParagraphs.replace(/<[^>]+>/g, ' ');
  return decodeXmlEntities(plain)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function parseUploadedDocument(params: {
  fileName: string;
  base64Data: string;
}): Promise<ParsedDocument> {
  const ext = params.fileName.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file format ".${ext}". Supported formats: PDF, DOCX, PPTX, TXT, MD.`
    );
  }

  const cleanBase64 = params.base64Data.includes(',')
    ? params.base64Data.split(',')[1]
    : params.base64Data;

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.byteLength === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.byteLength > 10 * 1024 * 1024) {
    throw new Error('File exceeds the 10 MB maximum size limit.');
  }

  if (ext === 'txt' || ext === 'md' || ext === 'markdown') {
    const text = buffer.toString('utf8').trim();
    if (!text) {
      throw new Error('Text file contains no readable content.');
    }
    return {
      text,
      sourceType: ext === 'txt' ? 'text' : 'markdown',
    };
  }

  if (ext === 'pdf') {
    return {
      text: `[PDF Document: ${params.fileName}]`,
      pdfBase64: cleanBase64,
      sourceType: 'pdf',
    };
  }

  if (ext === 'docx') {
    const zip = await JSZip.loadAsync(buffer);
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (!docXml) {
      throw new Error('Invalid DOCX archive: word/document.xml not found.');
    }
    const text = stripXmlTagsPreserveBreaks(docXml);
    if (!text) {
      throw new Error('No extractable text found in DOCX file.');
    }
    return { text, sourceType: 'docx' };
  }

  if (ext === 'pptx') {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const numA = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
        const numB = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
        return numA - numB;
      });

    if (slideFiles.length === 0) {
      throw new Error('Invalid PPTX archive: no slides found.');
    }

    const slideTexts: string[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.file(slideFiles[i])?.async('string');
      if (xml) {
        const cleaned = stripXmlTagsPreserveBreaks(xml);
        if (cleaned) {
          slideTexts.push(`Slide ${i + 1}\n${cleaned}`);
        }
      }
    }

    const combined = slideTexts.join('\n\n');
    if (!combined) {
      throw new Error('No extractable text found in PPTX slides.');
    }
    return { text: combined, sourceType: 'pptx' };
  }

  throw new Error('Unsupported document type.');
}

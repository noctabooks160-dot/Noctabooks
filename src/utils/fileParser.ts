import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import type { Chapter } from '../types';

try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();
} catch {
  // Fallback handled automatically by pdfjs main-thread execution if needed
}

export interface ParsedBookResult {
  title: string;
  chapters: Chapter[];
  rawText: string;
  format: 'PDF' | 'DOCX' | 'TXT' | 'EPUB';
}

function splitTextIntoChapters(rawText: string, fallbackTitle: string): Chapter[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [
      {
        id: `imp_ch_${Date.now()}_1`,
        number: 1,
        title: 'Capítulo 1',
        paragraphs: ['El archivo importado no contenía texto extraíble.'],
        publishedAt: new Date().toISOString().slice(0, 10),
        wordCount: 8,
        reads: 0,
        comments: [],
      },
    ];
  }

  const chapterRegex =
    /(?:^|\n)(?=(?:Cap[ií]tulo|CAP[IÍ]TULO|Chapter|CHAPTER|Pr[oó]logo|PR[OÓ]LOGO)\s+[^\n]*)/g;
  const segments = normalized.split(chapterRegex).map((s) => s.trim()).filter(Boolean);

  if (segments.length <= 1) {
    const paragraphs = normalized
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n/g, ' ').trim())
      .filter(Boolean);

    const chapters: Chapter[] = [];
    let currentParas: string[] = [];
    let currentWords = 0;

    for (const p of paragraphs) {
      const words = p.split(/\s+/).length;
      currentParas.push(p);
      currentWords += words;
      if (currentWords >= 1200) {
        const idx = chapters.length + 1;
        chapters.push({
          id: `imp_ch_${Date.now()}_${idx}`,
          number: idx,
          title: idx === 1 ? `${fallbackTitle} — Parte ${idx}` : `Capítulo ${idx}`,
          paragraphs: currentParas,
          publishedAt: new Date().toISOString().slice(0, 10),
          wordCount: currentWords,
          reads: 0,
          comments: [],
        });
        currentParas = [];
        currentWords = 0;
      }
    }

    if (currentParas.length > 0) {
      const idx = chapters.length + 1;
      chapters.push({
        id: `imp_ch_${Date.now()}_${idx}`,
        number: idx,
        title: chapters.length === 0 ? fallbackTitle : `Capítulo ${idx}`,
        paragraphs: currentParas,
        publishedAt: new Date().toISOString().slice(0, 10),
        wordCount: currentWords,
        reads: 0,
        comments: [],
      });
    }

    return chapters;
  }

  return segments.map((seg, i) => {
    const lines = seg.split('\n');
    const heading = lines[0].trim().slice(0, 80) || `Capítulo ${i + 1}`;
    const bodyText = lines.slice(1).join('\n').trim() || seg;
    const paragraphs = bodyText
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n/g, ' ').trim())
      .filter(Boolean);
    const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
    return {
      id: `imp_ch_${Date.now()}_${i + 1}`,
      number: i + 1,
      title: heading,
      paragraphs: paragraphs.length > 0 ? paragraphs : [bodyText],
      publishedAt: new Date().toISOString().slice(0, 10),
      wordCount,
      reads: 0,
      comments: [],
    };
  });
}

function extractParagraphsFromHtml(htmlString: string): { heading?: string; paragraphs: string[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');
  const hEl = doc.querySelector('h1, h2, h3, title');
  const heading = hEl?.textContent?.trim();
  const pNodes = Array.from(doc.querySelectorAll('p, div'));
  const rawParas = pNodes
    .filter((el) => el.tagName === 'P' || el.children.length === 0)
    .map((el) => el.textContent?.replace(/\s+/g, ' ').trim() || '')
    .filter((t) => t.length > 0);

  if (rawParas.length === 0) {
    const fallbackText = doc.body?.textContent?.replace(/\s+/g, ' ').trim() || '';
    return {
      heading,
      paragraphs: fallbackText ? [fallbackText] : [],
    };
  }
  return { heading, paragraphs: rawParas };
}

async function parseEpubFile(file: File, fallbackTitle: string): Promise<ParsedBookResult> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);

  let bookTitle = fallbackTitle;
  const spineFiles: string[] = [];

  // 1. Locate rootfile from META-INF/container.xml
  const containerFile = zip.file('META-INF/container.xml');
  if (containerFile) {
    const containerXml = await containerFile.async('text');
    const parser = new DOMParser();
    const containerDoc = parser.parseFromString(containerXml, 'application/xml');
    const rootPath = containerDoc.querySelector('rootfile')?.getAttribute('full-path');

    if (rootPath) {
      const opfFile = zip.file(rootPath);
      if (opfFile) {
        const opfXml = await opfFile.async('text');
        const opfDoc = parser.parseFromString(opfXml, 'application/xml');
        const dcTitle = opfDoc.querySelector('metadata title, dc\\:title')?.textContent?.trim();
        if (dcTitle) bookTitle = dcTitle;

        const opfDir = rootPath.includes('/') ? rootPath.slice(0, rootPath.lastIndexOf('/') + 1) : '';
        const manifestMap = new Map<string, string>();
        opfDoc.querySelectorAll('manifest item').forEach((item) => {
          const id = item.getAttribute('id');
          const href = item.getAttribute('href');
          const media = item.getAttribute('media-type') || '';
          if (id && href && (media.includes('html') || href.endsWith('.xhtml') || href.endsWith('.html'))) {
            manifestMap.set(id, decodeURIComponent(opfDir + href));
          }
        });

        opfDoc.querySelectorAll('spine itemref').forEach((ref) => {
          const idref = ref.getAttribute('idref');
          if (idref && manifestMap.has(idref)) {
            spineFiles.push(manifestMap.get(idref)!);
          }
        });
      }
    }
  }

  // Fallback if OPF spine was missing
  const targetPaths =
    spineFiles.length > 0
      ? spineFiles
      : Object.keys(zip.files)
          .filter((name) => /\.(xhtml|html|htm)$/i.test(name) && !name.toLowerCase().includes('nav'))
          .sort();

  const chapters: Chapter[] = [];
  const allTexts: string[] = [];

  for (const path of targetPaths) {
    const entry = zip.file(path);
    if (!entry) continue;
    const html = await entry.async('text');
    const { heading, paragraphs } = extractParagraphsFromHtml(html);
    if (paragraphs.length === 0) continue;
    const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
    if (wordCount < 5) continue; // Skip pure cover/empty wrapper files

    const idx = chapters.length + 1;
    chapters.push({
      id: `epub_ch_${Date.now()}_${idx}`,
      number: idx,
      title: heading && heading.length < 90 ? heading : `Capítulo ${idx}`,
      paragraphs,
      publishedAt: new Date().toISOString().slice(0, 10),
      wordCount,
      reads: 0,
      comments: [],
    });
    allTexts.push(paragraphs.join('\n\n'));
  }

  if (chapters.length === 0) {
    throw new Error('No se encontró texto legible dentro del archivo EPUB.');
  }

  return {
    title: bookTitle,
    chapters,
    rawText: allTexts.join('\n\n'),
    format: 'EPUB',
  };
}

export async function parseManuscriptFile(file: File): Promise<ParsedBookResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '');

  if (ext === 'epub') {
    return parseEpubFile(file, cleanTitle);
  }

  if (ext === 'txt' || ext === 'md') {
    const rawText = await file.text();
    return {
      title: cleanTitle,
      chapters: splitTextIntoChapters(rawText, cleanTitle),
      rawText,
      format: 'TXT',
    };
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const rawText = result.value || '';
    return {
      title: cleanTitle,
      chapters: splitTextIntoChapters(rawText, cleanTitle),
      rawText,
      format: 'DOCX',
    };
  }

  if (ext === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');
      pageTexts.push(strings);
    }
    const rawText = pageTexts.join('\n\n');
    return {
      title: cleanTitle,
      chapters: splitTextIntoChapters(rawText, cleanTitle),
      rawText,
      format: 'PDF',
    };
  }

  throw new Error('Formato no compatible. Subí un archivo PDF, EPUB, DOCX o TXT.');
}

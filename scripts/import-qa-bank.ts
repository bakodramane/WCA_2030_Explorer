/**
 * Replace data/wca-qa.csv with a Q&A bank exported from the curated workbook
 * (WCA2030_qa_bank_*.xlsx, sheet `wca_qa_bank`).
 *
 * Input: a JSON array of rows, one per workbook data row, in the workbook's column order:
 *   [Row ID, Question, Answer, Guideline excerpt, Printed page, Paragraph or source location,
 *    PDF page, Topic, Related references]
 * (Export it with any xlsx reader, e.g. openpyxl `ws.iter_rows(min_row=4, values_only=True)`.)
 *
 * Usage: npx tsx scripts/import-qa-bank.ts <rows.json>
 *
 * Conversions:
 * - A " … " inside the excerpt joins separate passages; it becomes the app's passage separator,
 *   and each passage gets the printed page where it verbatim starts (nearest the stated page).
 * - section_title comes from the chunk that contains the first passage (else from the paragraph
 *   number, else from the chunk covering the stated page), so it always names an outline section.
 * - tags = topic slug | section slug. confidence = High.
 * - A row whose excerpt cannot be found verbatim is kept but withheld (needs_owner_review = yes).
 */
import fs from 'node:fs';
import path from 'node:path';
import { writeCsvRecords, type CsvRecord } from './lib/csv';
import { compactKey } from './lib/normalise';
import { findStartPages, loadSourceText } from './lib/source-text';
import { joinPassages } from '../src/engine/excerpts';

const ROOT = process.cwd();
const CSV_OUT = path.join(ROOT, 'data', 'wca-qa.csv');
const HEADERS = ['question', 'answer', 'page_number', 'section_title', 'excerpt', 'tags', 'confidence', 'needs_owner_review', 'approved_by'];

type Row = [number, string, string, string, number, string, number, string, string | null];
interface ChunkLite { sectionTitle: string; paragraphs: string[]; printedPage: number; printedPageEnd: number; text: string }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

async function main(): Promise<void> {
  const input = process.argv[2];
  if (!input) throw new Error('Usage: npx tsx scripts/import-qa-bank.ts <rows.json>');
  const rows = JSON.parse(fs.readFileSync(input, 'utf-8')) as Row[];
  const chunks = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'chunks.json'), 'utf-8')) as ChunkLite[];
  const chunkKeys = chunks.map(c => compactKey(c.text));
  const source = await loadSourceText();

  const nearest = (hits: number[], page: number) => hits.reduce((b, h) => Math.abs(h - page) < Math.abs(b - page) ? h : b, hits[0]);
  const withheld: string[] = [];
  const seen = new Set<string>();

  const records: CsvRecord[] = [];
  for (const [id, question, answer, excerpt, printedPage, location, , topic] of rows) {
    const q = clean(question);
    if (seen.has(q.toLowerCase())) { console.warn(`  skip duplicate question (row ${id}): ${q}`); continue; }
    seen.add(q.toLowerCase());

    const passages = excerpt.split(/\s*…\s*/).map(clean).filter(Boolean);
    let verbatim = true;
    const pages = passages.map(p => {
      const hits = findStartPages(source, p);
      if (hits.length === 0) { verbatim = false; return printedPage; }
      return nearest(hits, printedPage);
    });
    if (!verbatim) withheld.push(`row ${id}: ${q}`);

    // Section: the chunk holding the first passage, nearest the page; else by paragraph; else by page.
    const key = compactKey(passages[0] ?? '');
    const byText = chunks
      .map((c, i) => ({ c, i }))
      .filter(({ i }) => key && chunkKeys[i].includes(key))
      .sort((a, b) => Math.abs(a.c.printedPage - pages[0]) - Math.abs(b.c.printedPage - pages[0]))[0]?.c;
    const para = /^(\d+(?:\.\d+)+)/.exec(String(location))?.[1];
    const byPara = para ? chunks.find(c => c.paragraphs.includes(para)) : undefined;
    const byPage = chunks.find(c => c.printedPage <= pages[0] && c.printedPageEnd >= pages[0]);
    const section = (byText ?? byPara ?? byPage)?.sectionTitle;
    if (!section) throw new Error(`No section found for row ${id}`);

    records.push({
      question: q,
      answer: clean(answer),
      page_number: pages.length > 1 ? pages.join('; ') : String(pages[0]),
      section_title: section,
      excerpt: joinPassages(passages),
      tags: [slug(topic), slug(section)].filter(Boolean).join('|'),
      confidence: 'High',
      needs_owner_review: verbatim ? 'no' : 'yes',
      approved_by: '',
    });
  }

  writeCsvRecords(CSV_OUT, HEADERS, records);
  console.log(`Wrote ${records.length} rows → ${path.relative(ROOT, CSV_OUT)}`);
  if (withheld.length) {
    console.warn(`${withheld.length} row(s) withheld (excerpt not verbatim in the source):`);
    withheld.forEach(w => console.warn(`  ${w}`));
  }
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });

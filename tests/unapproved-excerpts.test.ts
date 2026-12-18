// OD.2: excerpts flagged needs_owner_review are withheld until the owner approves them.
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { answerQuery } from '../src/engine/answer';
import type { RetrievalEngine } from '../src/engine/retrieval';
import { documentPassageBlockHtml } from '../src/ui/qa-block';
import { readCsvRecords } from '../scripts/lib/csv';
import { loadEngine } from '../scripts/lib/eval-engine';

const { records } = readCsvRecords(path.join(process.cwd(), 'data', 'wca-qa.csv'));
const withheld = records.filter(r => r.needs_owner_review === 'yes' && r.approved_by !== 'owner');

describe('OD.2 — unapproved excerpts are not served', () => {
  let engine: RetrievalEngine;
  beforeAll(async () => { engine = await loadEngine(path.join(process.cwd(), 'public', 'data')); }, 180_000);

  // reports/qa-excerpt-repairs.csv logs the pre-December-2026 bank. The current bank, imported from
  // WCA2030_qa_bank_final.xlsx by scripts/import-qa-bank.ts, arrived with no rows flagged.
  it('qa.json marks exactly the CSV\'s withheld rows unservable', () => {
    const unservable = engine.getAllQa().filter(r => r.servable === false).map(r => r.question).sort();
    expect(unservable).toEqual(withheld.map(r => r.question).sort());
  });

  it('qaSearch never returns a withheld row, even for its own exact question', async () => {
    const blocked = new Set(withheld.map(r => r.question));
    for (const q of blocked) {
      const hit = await engine.qaSearch(q);
      expect(hit === null || !blocked.has(hit.row.question), q).toBe(true);
    }
  }, 120_000);

  it.skipIf(withheld.length === 0)('flagged questions still get a cited answer from the document tier', async () => {
    for (const q of withheld.slice(0, 3).map(r => r.question)) {
      const outcome = await answerQuery(engine, q);
      expect(outcome.tier, q).not.toBe('not-found');
      // Another, approved curated row may legitimately answer; a withheld one never may.
      if (outcome.tier === 'verified') expect(withheld.some(r => r.question === outcome.qa.row.question), q).toBe(false);
    }
  }, 60_000);

  it('the reveal block for a withheld row shows a cited passage, or says none was found', () => {
    expect(documentPassageBlockHtml(null)).toContain('No passage');
    const html = documentPassageBlockHtml({ paragraphs: ['10.29'], sectionTitle: 'Data archiving', printedPage: 124, printedPageEnd: 124, text: 'Data archiving is…' } as never);
    expect(html).toContain('§10.29 · Data archiving · p. 124');
  });
});

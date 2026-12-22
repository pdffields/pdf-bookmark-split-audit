const test = require('node:test');
const assert = require('node:assert/strict');
const { auditPdfForSplit, buildChunkRanges } = require('./index.js');

test('extracts page count, outlines, bookmark titles, and split ranges', () => {
  const sample = Buffer.from(
    '%PDF-1.7\n' +
    '1 0 obj<</Type/Catalog/Outlines 5 0 R>>endobj\n' +
    '2 0 obj<</Type/Page>>endobj\n3 0 obj<</Type/Page>>endobj\n4 0 obj<</Type/Page>>endobj\n' +
    '5 0 obj<</Title(Chapter 1 Overview)>>endobj\n6 0 obj<</Title(Chapter 2 Financials)>>endobj\n%%EOF'
  );
  const report = auditPdfForSplit(sample, 'annual-report.pdf', 2);
  assert.equal(report.pageCount, 3);
  assert.equal(report.hasOutlines, true);
  assert.equal(report.bookmarkCount, 2);
  assert.deepEqual(report.bookmarks, ['Chapter 1 Overview', 'Chapter 2 Financials']);
  assert.deepEqual(report.suggestedRanges, ['1-2', '3']);
});

test('buildChunkRanges handles edge sizes cleanly', () => {
  assert.deepEqual(buildChunkRanges(5, 2), ['1-2', '3-4', '5']);
  assert.deepEqual(buildChunkRanges(0, 5), []);
});

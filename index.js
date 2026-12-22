#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function buildChunkRanges(totalPages, chunkSize) {
  if (totalPages <= 0 || chunkSize <= 0) return [];
  const ranges = [];
  for (let start = 1; start <= totalPages; start += chunkSize) {
    const end = Math.min(totalPages, start + chunkSize - 1);
    ranges.push(start === end ? `${start}` : `${start}-${end}`);
  }
  return ranges;
}

function auditPdfForSplit(buf, fileName, chunkSize = 10) {
  const text = buf.toString('latin1');
  if (!text.startsWith('%PDF-')) {
    throw new Error(`Not a valid PDF file: ${fileName}`);
  }
  const pageCount = (text.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
  const hasOutlines = /\/Outlines\b/.test(text);
  const hasPageLabels = /\/PageLabels\b/.test(text);
  const encrypted = /\/Encrypt\b/.test(text);

  const bookmarks = [];
  const titleRe = /\/Title\s*\(([^()]{1,120})\)/g;
  let m;
  while ((m = titleRe.exec(text)) !== null) {
    const title = m[1].replace(/[\r\n\t]+/g, ' ').trim();
    if (title) bookmarks.push(title);
  }

  const avgBytesPerPage = pageCount > 0 ? Math.round(buf.byteLength / pageCount) : buf.byteLength;
  return {
    file: path.basename(fileName),
    bytes: buf.byteLength,
    pageCount,
    avgBytesPerPage,
    encrypted,
    hasOutlines,
    hasPageLabels,
    bookmarkCount: bookmarks.length,
    bookmarks: bookmarks.slice(0, 50),
    suggestedRanges: buildChunkRanges(pageCount, chunkSize),
    webTool: 'https://www.pdffields.com/split-pdf'
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const chunkIdx = args.indexOf('--chunk-size');
  const chunkSize = chunkIdx !== -1 && args[chunkIdx + 1] ? Math.max(1, Number(args[chunkIdx + 1]) || 10) : 10;
  const target = args.find((a, i) => !a.startsWith('--') && i !== chunkIdx + 1);
  if (!target) {
    console.error('Usage: pdf-bookmark-split-audit <file.pdf> [--chunk-size 10] [--json]');
    process.exit(1);
  }
  const report = auditPdfForSplit(fs.readFileSync(target), target, chunkSize);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`File: ${report.file} | Pages: ${report.pageCount} | Bookmarks: ${report.bookmarkCount} | Suggested Ranges: ${report.suggestedRanges.join(', ')}`);
    console.log(`Split locally in browser: ${report.webTool}`);
  }
}

module.exports = { auditPdfForSplit, buildChunkRanges };

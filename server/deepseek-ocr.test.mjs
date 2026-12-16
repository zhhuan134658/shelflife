import test from 'node:test';
import assert from 'node:assert/strict';
import { extractProductInfo } from './deepseek-ocr.js';

test('extracts name and explicit expiry from OCR layout text', () => {
  const result = extractProductInfo([
    '<｜ref｜>纯牛奶<｜/ref｜><｜box｜>[[1,2,3,4]]<｜/box｜>' +
    '<｜ref｜>生产日期 2026-12-01<｜/ref｜>' +
    '<｜ref｜>有效期至 2027-01-15<｜/ref｜>',
  ]);
  assert.equal(result.name, '纯牛奶');
  assert.equal(result.expiryDate, '2027-01-15');
  assert.deepEqual(result.dates, ['2026-12-01', '2027-01-15']);
});

test('does not treat production date as expiry', () => {
  const result = extractProductInfo(['酸奶\n生产日期\n2026年12月16日\n保质期 30 天']);
  assert.equal(result.expiryDate, '');
  assert.deepEqual(result.dates, ['2026-12-16']);
});

test('finds compact dates embedded in package print codes', () => {
  const result = extractProductInfo(['20261208E4 12:59\n20291208\n益生菌\n风味发酵乳']);
  assert.equal(result.name, '益生菌');
  assert.equal(result.expiryDate, '');
  assert.deepEqual(result.dates, ['2026-12-08', '2029-12-08']);
});

test('uses a compact date when explicitly labeled as expiry', () => {
  const result = extractProductInfo(['纯牛奶\n有效期至20291208']);
  assert.equal(result.expiryDate, '2029-12-08');
});

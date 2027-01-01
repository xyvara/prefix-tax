import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateTokens, findVolatile, analyzePrompt, comparePrompts, reorderPrompt, buildReport, SAMPLE_A, SAMPLE_B, SAMPLE_CLEAN } from '../src/core.js';

test('token estimate grows with text', () => {
  assert.ok(estimateTokens('hello world '.repeat(100)) > estimateTokens('hello world'));
  assert.equal(estimateTokens(''), 0);
});

test('finds timestamp, uuid and session id', () => {
  const v = findVolatile(SAMPLE_A);
  const types = v.map(x => x.type);
  assert.ok(types.includes('date') || types.includes('today-line'));
  assert.ok(types.includes('uuid'));
});

test('volatile at top breaks cache early', () => {
  const r = analyzePrompt(SAMPLE_A, { requestsPerDay: 1000, inputPricePerM: 3 });
  assert.ok(r.stablePct < 10, `stablePct=${r.stablePct}`);
  assert.equal(r.grade, 'F');
  assert.ok(r.savingMonth > 0);
});

test('clean prompt grades A with no volatile values', () => {
  const long = [1,2,3].map(i => SAMPLE_CLEAN.replaceAll('[', `[S${i} `)).join('\n');
  const r = analyzePrompt(long);
  assert.equal(r.volatile.length, 0);
  assert.equal(r.stablePct, 100);
  assert.equal(r.grade, 'A');
  assert.equal(r.savingDay, 0);
});

test('two samples share almost no prefix', () => {
  const c = comparePrompts(SAMPLE_A, SAMPLE_B);
  assert.equal(c.identical, false);
  assert.ok(c.sharedPct < 10, `sharedPct=${c.sharedPct}`);
  assert.ok(c.wastedTokens > 100);
});

test('identical prompts compare as identical', () => {
  const c = comparePrompts(SAMPLE_CLEAN, SAMPLE_CLEAN);
  assert.equal(c.identical, true);
  assert.equal(c.wastedTokens, 0);
});

test('reorder moves volatile lines to the end', () => {
  const { fixed, moved } = reorderPrompt(SAMPLE_A);
  assert.ok(moved >= 1);
  const r = analyzePrompt(fixed);
  assert.ok(r.stablePct > 80, `stablePct=${r.stablePct}`);
  assert.ok(fixed.indexOf('Session id') > fixed.indexOf('Knowledge base'));
});

test('reorder is a no-op on clean text', () => {
  const { fixed, moved } = reorderPrompt(SAMPLE_CLEAN);
  assert.equal(moved, 0);
  assert.equal(fixed, SAMPLE_CLEAN);
});

test('saving scales with requests and price', () => {
  const small = analyzePrompt(SAMPLE_A, { requestsPerDay: 100, inputPricePerM: 3 });
  const big = analyzePrompt(SAMPLE_A, { requestsPerDay: 10000, inputPricePerM: 3 });
  assert.ok(big.savingDay > small.savingDay * 50);
});

test('duplicate blocks are flagged', () => {
  const block = 'This exact policy paragraph is repeated word for word in the prompt again and again.';
  const r = analyzePrompt(`${block}\n\n${block}\n\n${block}`);
  assert.ok(r.duplicates.length >= 2);
  assert.ok(r.dupTokens > 0);
});

test('short prompt warns about minimum cacheable prefix', () => {
  const r = analyzePrompt('You are helpful. Answer briefly.');
  assert.ok(r.findings.some(f => /512/.test(f.text)));
});

test('placeholders and hashes are volatile', () => {
  const v = findVolatile('Hello {{user_name}}, build a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2');
  assert.ok(v.some(x => x.type === 'placeholder'));
  assert.ok(v.some(x => x.type === 'hash'));
});

test('empty input does not crash', () => {
  const r = analyzePrompt('');
  assert.equal(r.totalTokens, 0);
  assert.ok(r.findings.length >= 1);
});

test('report contains grade, saving and fix', () => {
  const r = analyzePrompt(SAMPLE_A);
  const md = buildReport(r, comparePrompts(SAMPLE_A, SAMPLE_B));
  assert.match(md, /Grade: \*\*F\*\*/);
  assert.match(md, /Saving:/);
  assert.match(md, /Two-request comparison/);
});

test('volatile near the end keeps a high grade', () => {
  const text = [1,2,3].map(i => SAMPLE_CLEAN.replaceAll('[', `[S${i} `)).join('\n') + '\nToday is 2027-01-01.';
  const r = analyzePrompt(text);
  assert.ok(r.stablePct > 90, `stablePct=${r.stablePct}`);
  assert.ok(['A', 'B'].includes(r.grade));
});

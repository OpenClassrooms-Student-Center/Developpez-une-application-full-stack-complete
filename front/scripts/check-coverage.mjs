#!/usr/bin/env node
import { readFileSync } from 'fs';
import { resolve } from 'path';

const possiblePaths = [
  resolve(process.cwd(), 'coverage', 'coverage-summary.json'),
  resolve(process.cwd(), 'coverage', 'front', 'coverage-summary.json')
];

let summaryPath = possiblePaths.find(p => {
  try {
    readFileSync(p);
    return true;
  } catch {
    return false;
  }
});

if (!summaryPath) {
  console.error('Failed to read coverage summary: no coverage-summary.json found');
  console.error('Tried:', possiblePaths);
  process.exit(1);
}

try {
  const raw = readFileSync(summaryPath, 'utf-8');
  const summary = JSON.parse(raw);
  const total = summary.total || {};

  const thresholds = {
    lines: 80,
    statements: 80,
    functions: 80,
    branches: 80
  };

  let failed = false;
  const results = [];

  for (const key of Object.keys(thresholds)) {
    const pct = total[key]?.pct;
    const threshold = thresholds[key];
    if (typeof pct !== 'number') {
      results.push(`- ${key}: N/A (missing in report)`);
      failed = true;
      continue;
    }
    const ok = pct >= threshold;
    results.push(`- ${key}: ${pct.toFixed(2)}% ${ok ? '>= ' + threshold + '%' : '< ' + threshold + '%'} ${ok ? 'OK' : 'FAIL'}`);
    if (!ok) failed = true;
  }

  console.log('Coverage threshold check (>= 80%):');
  for (const line of results) console.log(line);

  if (failed) {
    console.error('\nCoverage thresholds not met.');
    process.exit(1);
  }

  console.log('\nAll coverage thresholds met.');
} catch (err) {
  console.error('Failed to read coverage summary:', err.message);
  console.error('Make sure to run tests with coverage enabled (coverage-summary.json expected in coverage/).');
  process.exit(1);
}

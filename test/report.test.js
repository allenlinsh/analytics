import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { summary, breakdown } from '../src/report.js';

test('the demo prints a complete report without credentials or Wrangler', () => {
  const output = execFileSync(process.execPath, ['src/cli.js', '--demo'], {
    encoding: 'utf8', env: { PATH: '', NO_COLOR: '1' },
  });
  const [total, ...sections] = stripVTControlCharacters(output).split('\n\n');
  assert.equal(total, 'Last 24h   227 arrivals   384 page loads');
  assert.deepEqual(sections.map(section => section.split(' ')[0]), ['page', 'referrer', 'country', 'device']);
});

test('combines numeric strings by dimension and sorts by page loads', () => {
  const rows = [
    { page: '/', arrivals: '2', loads: '6' },
    { page: '/guide/', arrivals: '3', loads: '7' },
    { page: '/', arrivals: '1', loads: '3' },
  ];
  assert.equal(stripVTControlCharacters(summary(rows, 24)), 'Last 24h   6 arrivals   16 page loads');
  const [, first, second] = stripVTControlCharacters(breakdown(rows, 'page')).split('\n');
  assert.match(first, /^\/\s+█+\s+3\s+9$/);
  assert.match(second, /^\/guide\/\s+█+\s+3\s+7$/);
});

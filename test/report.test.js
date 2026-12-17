import assert from 'node:assert/strict';
import test from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { summary, breakdown } from '../src/report.js';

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

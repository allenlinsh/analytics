import { styleText } from 'node:util';

export const dimensions = ['page', 'referrer', 'country', 'device'];

export function summary(rows, hours) {
  const sum = key => rows.reduce((n, row) => n + Number(row[key]), 0);
  const count = key => styleText('bold', String(sum(key)));
  return `Last ${hours}h   ${count('arrivals')} arrivals   ${count('loads')} page loads`;
}

export function breakdown(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row[key]) ?? { label: row[key], arrivals: 0, loads: 0 };
    group.arrivals += Number(row.arrivals);
    group.loads += Number(row.loads);
    groups.set(row[key], group);
  }
  const top = [...groups.values()].sort((a, b) => b.loads - a.loads).slice(0, 10);
  const width = Math.min(40, Math.max(18, ...top.map(row => row.label.length)));
  const lines = [styleText('gray', key.padEnd(width + 20) + '  arrivals     loads')];
  for (const { label, arrivals, loads } of top) {
    const bar = '█'.repeat(Math.max(1, Math.round(18 * loads / top[0].loads)));
    const name = label.length > width ? label.slice(0, width - 1) + '…' : label;
    lines.push(name.padEnd(width) + '  ' + styleText('cyan', bar.padEnd(18)) +
      String(arrivals).padStart(10) + String(loads).padStart(10));
  }
  return lines.join('\n');
}

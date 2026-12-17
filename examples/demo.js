import { setTimeout as wait } from 'node:timers/promises';
import { breakdown, dimensions, summary } from '../src/report.js';

const rows = [
  ['/', 'direct', 'US', 'desktop', 108, 108],
  ['/', 'news.example', 'GB', 'mobile', 68, 68],
  ['/guide/', 'internal', 'US', 'desktop', 84, 0],
  ['/guide/', 'search.example', 'DE', 'mobile', 32, 32],
  ['/docs/', 'internal', 'JP', 'tablet', 47, 0],
  ['/about/', 'internal', 'GB', 'mobile', 26, 0],
  ['/docs/', 'direct', 'DE', 'desktop', 19, 19],
].map(([page, referrer, country, device, loads, arrivals]) =>
  ({ page, referrer, country, device, loads, arrivals }));

for (const key of dimensions) {
  if (process.stdout.isTTY) console.clear();
  console.log(summary(rows, 24) + '\n\n' + breakdown(rows, key));
  if (process.stdout.isTTY) await wait(2000);
}

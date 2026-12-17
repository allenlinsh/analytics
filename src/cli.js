#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { breakdown, dimensions, summary } from './report.js';

const [dataset, period = '24'] = process.argv.slice(2);
const hours = Number(period);
if (dataset === '--help') {
  console.log('cf-traffic <dataset> [hours]\ncf-traffic --demo');
  process.exit(0);
}

function wrangler(...args) {
  return JSON.parse(execFileSync('npx', ['--no-install', 'wrangler', ...args, '--json'], { encoding: 'utf8' }));
}

function accountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const { accounts } = wrangler('whoami');
  if (accounts?.length !== 1) throw new Error('Set CLOUDFLARE_ACCOUNT_ID to the project account.');
  return accounts[0].id;
}

async function query() {
  if (!dataset || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(dataset)) throw new Error('Expected a dataset name.');
  if (!Number.isSafeInteger(hours) || hours < 1) throw new Error('Expected a positive number of hours.');

  const account = accountId();
  const token = process.env.CLOUDFLARE_API_TOKEN || wrangler('auth', 'token').token;
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: `SELECT index1 AS page, blob1 AS referrer, blob2 AS country, blob3 AS device,
        SUM(_sample_interval) AS loads, SUM(_sample_interval * double1) AS arrivals
      FROM ${dataset}
      WHERE timestamp >= NOW() - INTERVAL '${hours}' HOUR
      GROUP BY page, referrer, country, device
      FORMAT JSON`,
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()).data;
}

const data = dataset === '--demo' ? (await import('./sample.js')).default : await query();
console.log(summary(data, hours));
if (data.length) {
  for (const key of dimensions) console.log('\n' + breakdown(data, key));
}

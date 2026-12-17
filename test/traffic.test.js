import assert from 'node:assert/strict';
import test from 'node:test';
import { recordPage, track } from '../src/index.js';
import { onRequestGet as blog } from '../examples/pages/functions/_middleware.js';
import worker from '../examples/worker.js';

const onRequestGet = track({ hostname: 'www.example.org', internalHosts: ['example.org'] });

async function visit(headers, host = 'www.example.org', status = 200) {
  const request = new Request(`https://${host}/guide/?private=1`, {
    headers: { 'user-agent': 'Mozilla/5.0 (iPhone) Mobile', accept: 'text/html', ...headers },
  });
  request.cf = { country: 'US' };
  const response = new Response('page', { status, headers: { 'content-type': 'text/html' } });
  const events = [];
  const env = { TRAFFIC: { writeDataPoint: event => events.push(event) } };
  assert.equal(await onRequestGet({ request, env, next: () => response }), response);
  return events;
}

test('records only the page path, referrer host, country, device and arrival flag', async () => {
  assert.deepEqual(await visit({ referer: 'https://news.example/private?x=1', 'sec-fetch-dest': 'document' }), [
    { indexes: ['/guide/'], blobs: ['news.example', 'US', 'mobile'], doubles: [1] },
  ]);
  assert.deepEqual((await visit({}))[0].doubles, [1]);
  for (const referer of ['http://192.0.2.1/', 'http://[::1]/', 'invalid']) {
    assert.equal((await visit({ referer }))[0].blobs[0], 'direct');
  }
  assert.deepEqual((await visit({ referer: 'https://www.example.org/about/' }))[0].doubles, [0]);
});

test('ignores offline warmups, embeds, prefetch, crawlers, previews and errors', async () => {
  for (const headers of [
    { 'sec-fetch-mode': 'cors' }, { 'sec-fetch-dest': 'empty' }, { 'sec-fetch-dest': 'iframe' },
    { accept: '*/*' }, { purpose: 'prefetch' }, { 'sec-purpose': 'prefetch;prerender' },
    { 'user-agent': 'Twitterbot/1.0' }, { 'user-agent': 'Googlebot/2.1' },
  ]) assert.deepEqual(await visit(headers), []);
  assert.deepEqual(await visit({}, 'preview.pages.dev'), []);
  assert.deepEqual(await visit({}, 'www.example.org', 404), []);
});

test('a Worker can use its own binding and internal hosts', () => {
  const request = new Request('https://docs.example.org/start/', {
    headers: { referer: 'https://example.org/', 'user-agent': 'Mozilla/5.0', 'sec-fetch-dest': 'document' },
  });
  const response = new Response('', { headers: { 'content-type': 'text/html' } });
  const events = [];
  const dataset = { writeDataPoint: event => events.push(event) };
  const options = { hostname: 'docs.example.org', internalHosts: ['example.org'] };
  recordPage(request, response, dataset, options);
  recordPage(new Request(request, { method: 'POST' }), response, dataset, options);
  recordPage(request, Response.json({}), dataset, options);
  assert.deepEqual(events, [{ indexes: ['/start/'], blobs: ['internal', 'XX', 'desktop'], doubles: [0] }]);
});

test('Pages example groups post IDs and skips monitors', async () => {
  const events = [];
  const env = { COUNTS: { writeDataPoint: event => events.push(event) } };
  const next = () => new Response('ok', { headers: { 'content-type': 'text/html' } });
  for (const headers of [{}, { 'X-Monitor': '1' }]) {
    const request = new Request('https://blog.example.org/posts/42', {
      headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0', ...headers },
    });
    assert.equal(await (await blog({ request, env, next })).text(), 'ok');
  }
  assert.deepEqual(events, [{ indexes: ['/posts/:id'], blobs: ['direct', 'XX', 'desktop'], doubles: [1] }]);
});

test('Worker example treats cross-domain links as internal and excludes account pages', async () => {
  const events = [];
  const env = {
    TRAFFIC: { writeDataPoint: event => events.push(event) },
    ASSETS: { fetch: () => new Response('ok', { headers: { 'content-type': 'text/html' } }) },
  };
  for (const path of ['/guide/', '/account', '/account/42']) {
    const request = new Request('https://docs.example.org' + path, {
      headers: { accept: 'text/html', referer: 'https://example.org/', 'user-agent': 'Mozilla/5.0' },
    });
    assert.equal(await (await worker.fetch(request, env)).text(), 'ok');
  }
  assert.deepEqual(events, [{ indexes: ['/guide/'], blobs: ['internal', 'XX', 'desktop'], doubles: [0] }]);
});

test('a failed analytics write leaves the page readable', async t => {
  t.mock.method(console, 'warn', () => {});
  const request = new Request('https://www.example.org/', {
    headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0' },
  });
  const next = () => new Response('ok', { headers: { 'content-type': 'text/html' } });
  const env = { TRAFFIC: { writeDataPoint() { throw new Error('unavailable'); } } };
  assert.equal(await (await onRequestGet({ request, next, env })).text(), 'ok');
  assert.equal(console.warn.mock.callCount(), 1);
});

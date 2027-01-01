import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const appOrigin = 'https://ezehchi1.github.io';

function request(path, method = 'GET', origin = appOrigin) {
  return new Request(`https://relay.example${path}`, {
    method,
    headers: origin ? { Origin: origin } : {}
  });
}

test('proxies validated CryptoCompare requests with app CORS headers', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamUrl;
  globalThis.fetch = async url => {
    upstreamUrl = new URL(url);
    return new Response('{"Data":{"Data":[]}}', { status: 200 });
  };

  try {
    const response = await worker.fetch(
      request('/cryptocompare?endpoint=histominute&fsym=ETH&tsym=USD&aggregate=5&limit=100&toTs=1700000000'),
      { APP_ORIGIN: appOrigin }
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), appOrigin);
    assert.equal(upstreamUrl.hostname, 'min-api.cryptocompare.com');
    assert.equal(upstreamUrl.pathname, '/data/v2/histominute');
    assert.equal(upstreamUrl.searchParams.get('aggregate'), '5');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('proxies validated Bybit requests to the fixed market endpoint', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamUrl;
  globalThis.fetch = async url => {
    upstreamUrl = new URL(url);
    return new Response('{"retCode":0}', { status: 200 });
  };

  try {
    const response = await worker.fetch(
      request('/bybit?category=spot&symbol=ETHUSDT&interval=5&start=1700000000000&end=1700000300000&limit=100'),
      { APP_ORIGIN: appOrigin }
    );
    assert.equal(response.status, 200);
    assert.equal(upstreamUrl.hostname, 'api.bybit.com');
    assert.equal(upstreamUrl.searchParams.get('symbol'), 'ETHUSDT');
    assert.equal(upstreamUrl.searchParams.get('limit'), '100');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects invalid provider parameters before making an upstream request', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Upstream should not be called for invalid requests');
  };

  try {
    const response = await worker.fetch(
      request('/bybit?category=spot&symbol=bad.example&interval=5&start=1700000000000&end=1700000300000&limit=100'),
      { APP_ORIGIN: appOrigin }
    );
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'Invalid Bybit market' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects other origins and requests without an origin', async () => {
  for (const origin of ['https://untrusted.example', null]) {
    const response = await worker.fetch(
      request('/cryptocompare?endpoint=histoday&fsym=ETH&tsym=USD&limit=10&toTs=1700000000', 'GET', origin),
      { APP_ORIGIN: appOrigin }
    );
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  }
});

test('handles CORS preflight and rejects unsupported methods', async () => {
  const options = await worker.fetch(request('/bybit', 'OPTIONS'), { APP_ORIGIN: appOrigin });
  assert.equal(options.status, 204);
  assert.equal(options.headers.get('Access-Control-Allow-Methods'), 'GET, OPTIONS');

  const post = await worker.fetch(request('/bybit', 'POST'), { APP_ORIGIN: appOrigin });
  assert.equal(post.status, 405);
});

test('exposes a health check without requiring an Origin header', async () => {
  const response = await worker.fetch(request('/health', 'GET', null), { APP_ORIGIN: appOrigin });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

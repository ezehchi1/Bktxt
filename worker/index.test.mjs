import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const env = { APP_ORIGIN: 'https://ezehchi1.github.io' };

test('forwards validated kline requests and returns CORS headers', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamUrl;
  globalThis.fetch = async url => {
    upstreamUrl = new URL(url);
    return new Response('[]', { status: 200 });
  };

  try {
    const request = new Request(
      'https://proxy.example/?symbol=ETHUSDT&interval=5m&startTime=1000&endTime=2000&limit=100',
      { headers: { Origin: env.APP_ORIGIN } }
    );
    const response = await worker.fetch(request, env);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), env.APP_ORIGIN);
    assert.equal(upstreamUrl.hostname, 'data-api.binance.vision');
    assert.equal(upstreamUrl.searchParams.get('symbol'), 'ETHUSDT');
    assert.equal(upstreamUrl.searchParams.get('limit'), '100');
    assert.equal(await response.text(), '[]');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects invalid symbols without calling Binance', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('Upstream should not be called for invalid input');
  };

  try {
    const request = new Request(
      'https://proxy.example/?symbol=ETH%2FUSDT&interval=5m&startTime=1000&endTime=2000',
      { headers: { Origin: env.APP_ORIGIN } }
    );
    const response = await worker.fetch(request, env);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'Invalid symbol' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('requires both range bounds', async () => {
  const request = new Request(
    'https://proxy.example/?symbol=ETHUSDT&interval=5m&startTime=1000',
    { headers: { Origin: env.APP_ORIGIN } }
  );
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid time range' });
});

test('rejects requests from origins other than the Pages app', async () => {
  const request = new Request('https://proxy.example/?symbol=ETHUSDT', {
    headers: { Origin: 'https://untrusted.example' }
  });
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 403);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
});

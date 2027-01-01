const BINANCE_KLINES_URL = 'https://data-api.binance.vision/api/v3/klines';
const DEFAULT_APP_ORIGIN = 'https://ezehchi1.github.io';
const VALID_INTERVALS = new Set([
  '1s', '1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '6h',
  '8h', '12h', '1d', '3d', '1w', '1M'
]);

function responseWithCors(request, env, body, status = 200, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  const origin = request.headers.get('Origin');
  const allowedOrigin = env.APP_ORIGIN || DEFAULT_APP_ORIGIN;

  headers.set('Vary', 'Origin');
  if (origin === allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (body !== null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json; charset=utf-8');
  }

  return new Response(body, { status, headers });
}

function errorResponse(request, env, message, status) {
  return responseWithCors(
    request,
    env,
    JSON.stringify({ error: message }),
    status
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowedOrigin = env.APP_ORIGIN || DEFAULT_APP_ORIGIN;

    if (origin && origin !== allowedOrigin) {
      return errorResponse(request, env, 'Origin not allowed', 403);
    }
    if (url.pathname !== '/') {
      return errorResponse(request, env, 'Not found', 404);
    }
    if (request.method === 'OPTIONS') {
      return responseWithCors(request, env, null, 204);
    }
    if (request.method !== 'GET') {
      return errorResponse(request, env, 'Method not allowed', 405);
    }

    const symbol = url.searchParams.get('symbol') || '';
    const interval = url.searchParams.get('interval') || '';
    const startTimeValue = url.searchParams.get('startTime');
    const endTimeValue = url.searchParams.get('endTime');
    const startTime = Number(startTimeValue);
    const endTime = Number(endTimeValue);
    const limit = Number(url.searchParams.get('limit') || 1000);

    if (!/^[A-Z0-9]{2,20}$/.test(symbol)) {
      return errorResponse(request, env, 'Invalid symbol', 400);
    }
    if (!VALID_INTERVALS.has(interval)) {
      return errorResponse(request, env, 'Invalid interval', 400);
    }
    if (startTimeValue === null || endTimeValue === null ||
        !Number.isSafeInteger(startTime) || !Number.isSafeInteger(endTime) ||
        startTime < 0 || endTime < startTime) {
      return errorResponse(request, env, 'Invalid time range', 400);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
      return errorResponse(request, env, 'Limit must be between 1 and 1000', 400);
    }

    const upstreamUrl = new URL(BINANCE_KLINES_URL);
    upstreamUrl.searchParams.set('symbol', symbol);
    upstreamUrl.searchParams.set('interval', interval);
    upstreamUrl.searchParams.set('startTime', String(startTime));
    upstreamUrl.searchParams.set('endTime', String(endTime));
    upstreamUrl.searchParams.set('limit', String(limit));

    try {
      const upstream = await fetch(upstreamUrl);
      const headers = new Headers({
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json; charset=utf-8'
      });
      if (upstream.ok) headers.set('Cache-Control', 'public, max-age=60');
      const body = await upstream.text();
      return responseWithCors(request, env, body, upstream.status, headers);
    } catch {
      return errorResponse(request, env, 'Unable to reach Binance market data', 502);
    }
  }
};

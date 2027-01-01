const DEFAULT_APP_ORIGIN = 'https://ezehchi1.github.io';
const CRYPTOCOMPARE_URL = 'https://min-api.cryptocompare.com/data/v2/';
const BYBIT_URL = 'https://api.bybit.com/v5/market/kline';
const CRYPTOCOMPARE_ENDPOINTS = new Set(['histominute', 'histohour', 'histoday']);
const CRYPTOCOMPARE_SYMBOLS = new Set(['ETH', 'XRP', 'BTC', 'SOL', 'BNB', 'EUR', 'PAXG']);
const BYBIT_SYMBOLS = new Set([
  'ETHUSDT', 'XRPUSDT', 'BTCUSDT', 'SOLUSDT', 'BNBUSDT', 'EURUSDT', 'PAXGUSDT'
]);
const BYBIT_INTERVALS = new Set(['5', '15', '60', '240', 'D']);

function responseWithCors(request, env, body, status = 200, headers = {}) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Vary', 'Origin');
  if (request.headers.get('Origin') === (env.APP_ORIGIN || DEFAULT_APP_ORIGIN)) {
    responseHeaders.set('Access-Control-Allow-Origin', env.APP_ORIGIN || DEFAULT_APP_ORIGIN);
    responseHeaders.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }
  if (body !== null && !responseHeaders.has('Content-Type')) {
    responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
  }
  return new Response(body, { status, headers: responseHeaders });
}

function errorResponse(request, env, message, status) {
  return responseWithCors(request, env, JSON.stringify({ error: message }), status);
}

function integerParam(params, name, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const value = params.get(name);
  if (value === null || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
}

function validatedCryptoCompareUrl(params) {
  const endpoint = params.get('endpoint') || '';
  const fsym = params.get('fsym') || '';
  const tsym = params.get('tsym') || '';
  const aggregateValue = params.get('aggregate');
  const aggregate = aggregateValue === null
    ? 1
    : integerParam(params, 'aggregate', { min: 1, max: 15 });
  const limit = integerParam(params, 'limit', { min: 1, max: 2000 });
  const toTs = integerParam(params, 'toTs', { min: 1 });

  if (!CRYPTOCOMPARE_ENDPOINTS.has(endpoint)) return 'Invalid CryptoCompare endpoint';
  if (!CRYPTOCOMPARE_SYMBOLS.has(fsym) || tsym !== 'USD') return 'Invalid CryptoCompare market';
  if (aggregate === null || ![1, 4, 5, 15].includes(aggregate)) {
    return 'Invalid aggregation interval';
  }
  if (limit === null || toTs === null) return 'Invalid candle request range';

  const upstreamUrl = new URL(endpoint, CRYPTOCOMPARE_URL);
  upstreamUrl.searchParams.set('fsym', fsym);
  upstreamUrl.searchParams.set('tsym', tsym);
  upstreamUrl.searchParams.set('aggregate', String(aggregate));
  upstreamUrl.searchParams.set('limit', String(limit));
  upstreamUrl.searchParams.set('toTs', String(toTs));
  return upstreamUrl;
}

function validatedBybitUrl(params) {
  const category = params.get('category') || '';
  const symbol = params.get('symbol') || '';
  const interval = params.get('interval') || '';
  const start = integerParam(params, 'start', { min: 1 });
  const end = integerParam(params, 'end', { min: 1 });
  const limit = integerParam(params, 'limit', { min: 1, max: 1000 });

  if (category !== 'spot' || !BYBIT_SYMBOLS.has(symbol)) return 'Invalid Bybit market';
  if (!BYBIT_INTERVALS.has(interval)) return 'Invalid Bybit interval';
  if (start === null || end === null || end < start || limit === null) {
    return 'Invalid candle request range';
  }

  const upstreamUrl = new URL(BYBIT_URL);
  upstreamUrl.searchParams.set('category', category);
  upstreamUrl.searchParams.set('symbol', symbol);
  upstreamUrl.searchParams.set('interval', interval);
  upstreamUrl.searchParams.set('start', String(start));
  upstreamUrl.searchParams.set('end', String(end));
  upstreamUrl.searchParams.set('limit', String(limit));
  return upstreamUrl;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowedOrigin = env.APP_ORIGIN || DEFAULT_APP_ORIGIN;
    const origin = request.headers.get('Origin');

    if (url.pathname === '/health' && request.method === 'GET') {
      return responseWithCors(
        request,
        env,
        JSON.stringify({ status: 'ok' }),
        200,
        { 'Cache-Control': 'no-store' }
      );
    }
    if (origin !== allowedOrigin) {
      return errorResponse(request, env, 'Origin not allowed', 403);
    }
    if (request.method === 'OPTIONS') {
      return responseWithCors(request, env, null, 204);
    }
    if (request.method !== 'GET') {
      return errorResponse(request, env, 'Method not allowed', 405);
    }

    const upstreamUrl = url.pathname === '/cryptocompare'
      ? validatedCryptoCompareUrl(url.searchParams)
      : url.pathname === '/bybit'
        ? validatedBybitUrl(url.searchParams)
        : 'Not found';
    if (typeof upstreamUrl === 'string') {
      const status = upstreamUrl === 'Not found' ? 404 : 400;
      return errorResponse(request, env, upstreamUrl, status);
    }

    try {
      const upstream = await fetch(upstreamUrl, { redirect: 'error' });
      const body = await upstream.text();
      return responseWithCors(request, env, body, upstream.status, {
        'Cache-Control': upstream.ok ? 'public, max-age=60' : 'no-store',
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json; charset=utf-8'
      });
    } catch {
      return errorResponse(request, env, 'Unable to reach the market-data provider', 502);
    }
  }
};

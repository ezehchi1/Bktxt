# Bktxt

The static backtest app tries public, no-key candle endpoints directly from the
browser: CryptoCompare, Bybit, OKX, then Gate.io. It caches up to 5,000 candles
for offline replay. No API key, account, proxy, or extra deployment is needed.

Direct browser requests still depend on the phone/network being able to reach
at least one provider and on that provider allowing cross-origin requests. A
static site cannot bypass network blocks; a server-side relay would require
hosting and deployment outside this repository.

# Bktxt

The static backtest app tries public, no-key candle endpoints from the browser:
CryptoCompare, Bybit, OKX, then Gate.io. If a direct request fails, it retries
through AllOrigins, CodeTabs, and CORSProxy public relays. It caches up to
5,000 candles for offline replay. No API key, account, or user configuration
is needed.

The public relays receive the requested provider URL, including the selected
market and time range, and may rate-limit or become unavailable. If the phone's
network blocks the providers and both relays, a static app cannot bypass that
restriction without a separately hosted relay.

# Bktxt

The static backtest app downloads public candles directly in the browser,
without API keys or a separate proxy. It tries CryptoCompare first and Bybit
second. The app maps the selected pair to the provider's market symbol and
caches up to 5,000 candles for offline replay.
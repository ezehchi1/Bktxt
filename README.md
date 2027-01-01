# Bktxt

## Binance candle data

The static GitHub Pages app requests Binance candles directly by default. If
your network blocks Binance, deploy the included Cloudflare Worker as a
same-origin CORS proxy:

1. Install Wrangler and authenticate with `npx wrangler login`.
2. From this repository, deploy with `npx wrangler deploy`.
3. Copy the deployed `https://…workers.dev` origin into **Setup → Cloudflare
   Worker URL** in the app.

The Worker only forwards validated public kline requests to Binance. Its
allowed browser origin is set in `wrangler.toml`; update `APP_ORIGIN` if the
Pages site uses a different domain. The Worker URL is saved in browser storage.

The app also falls back to Binance's public historical ZIP archive. If that
host is blocked too, download the matching ZIP/CSV from
`https://data.binance.vision/` using another connection/device and import it
in **Setup**; the file is filtered by the selected pair, timeframe, and dates.
Monthly archives use
`/data/spot/monthly/klines/<SYMBOL>/<INTERVAL>/<SYMBOL>-<INTERVAL>-YYYY-MM.zip`.

If Binance's API is unreachable, the app tries Coinbase and CryptoCompare
public unauthenticated candle APIs for mapped USD markets. `4h` candles are
aggregated from hourly Coinbase candles. Since these are USD markets, prices
can differ slightly from the selected Binance USDT pair.
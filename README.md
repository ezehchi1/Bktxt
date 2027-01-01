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
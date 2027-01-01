# Bktxt

The static backtest app downloads public candles from CryptoCompare and Bybit,
then caches up to 5,000 candles in the browser for replay. Direct requests need
no keys, but some mobile networks block these providers. For those networks,
deploy the included Cloudflare Worker relay. The relay uses no exchange API
keys and only forwards requests to the two fixed market-data providers.

## One-time market-data relay setup

1. Create a Cloudflare account and an API token with permission to edit Workers
   Scripts. Keep the token private.
2. In this GitHub repository, open **Settings → Secrets and variables → Actions**
   and add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository
   secrets. Do not put either value in the app or share them in an issue.
3. Open **Actions → Deploy market-data relay → Run workflow** and wait for the
   deployment to succeed.
4. Cloudflare shows the Worker URL in the deployment output. It will look like
   `https://bktxt-market-data-relay.<your-account-subdomain>.workers.dev`.
   Open its `/health` URL to confirm it responds with `{"status":"ok"}`.
5. In the app's **Setup** panel, paste that HTTPS origin into **Market-data
   relay URL** and tap **Save**. The URL is saved only in that browser.

The relay accepts requests only from `https://ezehchi1.github.io`, validates
the requested market and candle parameters, and does not accept arbitrary
upstream URLs. If the relay URL is blank, the app continues to try providers
directly.

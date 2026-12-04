# NOMAD terminal adapter (Phase 3A)

The official root URL returns the Next.js website to browsers and an 80-column UTF-8 ANSI terminal homepage to curl. The same public origin serves `/cockpit`, `/sante`, `/alertes`, and `/mission` to curl. Responses are `text/plain; charset=utf-8`, `Cache-Control: private, no-store`, and vary on User-Agent and Accept.

```sh
curl -sL --max-time 10 https://YOUR-SITE/
curl -sL --max-time 10 https://YOUR-SITE/sante
curl -sL --max-time 10 https://YOUR-SITE/alertes
curl -sL --max-time 10 -X POST https://YOUR-SITE/api/simulation/sentinel/threshold
```

Replace `YOUR-SITE` with the deployed origin. The homepage uses `<site>` in long commands to preserve the 80-column layout. Root and screen rewrites run in Next.js; the existing Express process renders their text from the same in-memory Sentinel instance used by the dashboard and SSE. Browser clients continue to receive Next.js HTML and JSON from the threshold API.

Sentinel owns pulse, temperature, humidity, movement, wearable battery, radio, sensor health, risks and incidents. `/mission` maps the existing simulated mission resource. No independent NOMAD OS health JSON, persistence, SOS engine, or Express process is used. Missing pulse is shown as unavailable; lost radio and missed packets label readings last confirmed.

The formatting helpers and logo are adapted from the teammate's `NOMAD OS/lib/term.js` in the preserved `nomad-main.zip`. The teammate's wider mission lifecycle and animation remain deferred. This is a shared public demonstration state; another visitor's scenario or threshold command affects all clients. No authentication is required for the challenge demonstration.

The threshold POST invokes the existing `Sentinel.forceHeat()` risk path. It returns readable text for curl and the existing JSON contract for browser API calls; radio loss returns HTTP 409. Use `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` from the repository root. Test the public origin with the curl commands above and inspect terminal lines after stripping ANSI escapes.

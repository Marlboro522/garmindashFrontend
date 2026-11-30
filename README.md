# Life / Telemetry — frontend

Vanilla HTML, CSS and JS. Final contract: Body Battery summary has only `current`; all other metric cards use `current`, `average7d`, `deltaPercent7d`.

## Preview with sample data

`js/api.js` starts with `USE_MOCK_DATA = true`. From this directory run `python3 -m http.server 8000`, then open `http://localhost:8000`. This tests static files only; Python does not run Netlify Functions.

## Connect to the Go server

1. Your Go backend must expose the agreed JSON over a URL reachable from Netlify's servers (not `localhost` on your laptop, unless testing through a tunnel).
2. In Netlify site environment variables, set `TELEMETRY_API_URL` to the full backend endpoint URL, e.g. `https://your-backend.example/telemetry`. Optionally set `TELEMETRY_API_TOKEN` if your Go handler verifies Bearer tokens. Configure for Functions scope. Never commit tokens to JavaScript or HTML.
3. Deploy the `netlify/functions/activity.mjs` file with your site. The function is at `/.netlify/functions/activity`.
4. Change `USE_MOCK_DATA` to `false` in `js/api.js` and redeploy.
5. Open `https://YOUR-SUBDOMAIN/.netlify/functions/activity` to confirm the proxy returns the JSON, then load the dashboard.

Use `netlify dev` rather than a plain Python server if you want to exercise Netlify Functions locally; configure a reachable backend for that environment.

Privacy: the proxy route is publicly callable unless you add access control. Do not expose sensitive personal telemetry or a backend secret to public frontend code.

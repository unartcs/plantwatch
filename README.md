# PlantWatch

An equipment monitor for a simulated production line. The spindle drive starts with a vibration alarm. Select Vibration, clear the fault, watch the next reading and record a maintenance note. The alert filter can isolate affected equipment.

The browser requests one sample every two seconds over a WebSocket while visible. A Durable Object generates temperature, vibration and pressure for six machines. A rolling two-minute chart lives in the tab and begins with a simulated two-minute history. Faults and the last 60 maintenance events persist across refreshes. The simulator uses explicit fault toggles and never controls real equipment.

## Local development

Use Node.js 24 and npm. Run `npm ci`, then `npm test` and `npm run dev`. Open the URL printed by Wrangler. Rerun after client changes to rebuild the React app.

## Deployment

Run `npm run deploy` with Wrangler authenticated. Alternatively import this repository into Cloudflare Workers Builds with the Worker name matching the repository name, build command `npm run build` and deploy command `npx wrangler deploy`. The configuration includes the SQLite Durable Object migration and static asset binding. No database ID or payment keys are required.

## Demo boundaries

An anonymous HttpOnly cookie selects an isolated workspace. A storage alarm clears its records after roughly 24 hours. Use only fictitious information. This demo has no user identity verification or production abuse controls. Cloudflare usage quotas apply.

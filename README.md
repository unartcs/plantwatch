# PlantWatch

An interactive industrial monitoring dashboard for a fictional production facility. A portfolio project demonstrating React, TypeScript, live WebSockets, serverless state management, maintenance workflows and Highcharts time-series visualization.

## Experience

Overview shows live metrics for six simulated machines, Highcharts telemetry and alarms. Equipment lets you inspect individual machines, trigger and resolve simulated faults and record maintenance notes. Alerts and Maintenance show incident and service history. Each visitor's notes and faults persist in a Cloudflare Durable Object for a temporary anonymous session.

**Demonstration only:** No real industrial sensors, production machinery or external IoT platform are connected. Telemetry and incidents are synthetic.

## Local development

Run npm ci, npm test and npm run dev. The Cloudflare Worker hosts the frontend and API; the build config generates static assets before deployment.

## Highcharts terms

Highcharts is loaded from the official hosted script; it is not redistributed in this repository. Highcharts is proprietary software. Check the current Highsoft license and obtain permission for professional or commercial uses, including portfolio uses that qualify as professional: https://shop.highcharts.com/faq

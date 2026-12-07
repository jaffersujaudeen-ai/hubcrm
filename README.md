# UN Digital Hub CRM

A fresh React + Vite CRM starter for UN Digital Hub. It uses a glassmorphism visual system with a black-red, crimson and champagne palette.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (normally http://localhost:5173).

## Production build
```bash
npm run build
npm run preview
```

## Data storage
Records are stored in this browser's localStorage under the `unhub_crm_v1_` prefix. Use Settings → Download backup to export a JSON backup, and Restore backup to import it. Data does not automatically sync across browsers or devices.

## Current scope
- Dashboard with animated glass UI and chart.
- Local CRUD for leads, clients, projects, tasks, quotations, invoices, payments, expenses, documents and reports.
- Company profile and backup / restore.
- Responsive layout and reduced-motion support.

## Important implementation notes
This is a frontend starter. It does not yet include authentication, cloud sync, server-side validation, email/WhatsApp integrations, a production invoice/PDF engine, or a full accounting ledger. Do not treat the illustrative dashboard chart as actual revenue. Entered payments and invoices drive the KPI totals.

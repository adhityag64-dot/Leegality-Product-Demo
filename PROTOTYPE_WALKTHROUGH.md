# Leegality Integration Health Dashboard — Prototype Walkthrough

---

## Quick Start

```bash
# 1. Add your SMTP credentials to .env (copy from .env.example)
# 2. Run both servers with one command
npm run dev
```

Open **http://localhost:5173**

---

## Tab 1 — Overview

The default landing page. Everything a client needs to go from "something's wrong" to "fixed" without leaving this screen.

### Health Banner
- Auto-computes **RED / AMBER / GREEN** from the last 1 hour's failure rate
- RED = ≥15% failure rate or ≥5 failures in the last hour
- Pulses when not green — hard to miss

### KPI Cards (5)
| Card | What it does when clicked |
|---|---|
| Total API Calls | Resets all filters — shows everything |
| Success Rate | Filters log to successful calls only |
| Failed Calls | Filters log to failed calls only |
| Avg Latency | Filters to slow calls (>500ms) |
| Needs Attention | Filters to unresolved failed/pending calls |

> Click the same card again to deactivate the filter. A blue banner above the table confirms what's active.

### Needs Attention — Alerts Panel
- Groups failures by **root cause**, not individual rows
- Each alert shows: what happened, likely cause, suggested fix
- **"Retry all (N)"** fires optimistic retries with a 2s animation — 85% succeed in the mock
- **Dismiss** individual alerts or all at once
- Alerts auto-generate from live mock data — they disappear as you resolve things

### Filter Bar
- **Status:** All / Success / Failed / Pending
- **Endpoint:** `/documents/create`, `/sign/invite`, `/documents/status`, `/webhook/register`
- **Time range:** Last 1h / 24h / 7d
- **Error type:** Auth (401) / Timeout (504) / Validation (422) / Rate limit (429) / Server (500)
- **Search:** by Request ID

### API Call Log Table
- ~65 rows across 4 endpoints, seeded with a realistic incident story
- Row colors: red tint = failed, amber = pending/slow, white = success
- **Click any failed or pending row** to expand the drill-down panel:
  - Error message (monospace, red)
  - Plain-English **likely cause** and **suggested fix**
  - Redacted JSON **request payload**
  - **Transaction reference**
  - Action buttons:
    - **Retry** — enabled only on idempotency-safe endpoints (timeout, rate-limit, server errors). Hover the disabled button on auth/validation errors to see the tooltip: *"Not safe to retry — no idempotency key. Retrying could create duplicate documents."*
    - **Mark resolved** — removes from Needs Attention count
    - **Copy Request ID** — copies to clipboard with a ✓ confirmation

### Trend Chart (right column)
- **Stacked bars** = success (green) + failed (red) call volume per hour
- **Red line** = failure rate % on right Y-axis
- Dashed vertical reference line at the incident spike hour
- "Incident at 2 PM" badge auto-appears when peak rate ≥20%
- Hover any bar for full tooltip: total, success, failed, failure rate

---

## Tab 2 — Gap Detection

> The core differentiator. Surfaces missing calls that produce **zero errors anywhere** — they simply never arrived.

### How It Works
- Compares today's **received volume** against a **7-day hourly baseline** per endpoint
- If actual is >20% below expected → gap flagged (amber)
- If actual is >50% below expected → gap flagged (red)

### What You See
- **`/documents/create`** — 40% drop flagged (120 received vs 200 expected) — auto-expanded
- **Other 3 endpoints** — healthy, shown in a quiet green summary row

### Inside Each Gap Card
- Severity badge + drop percentage
- Headline: *"~80 calls unaccounted for in the 9 AM–12 PM window"*
- **Volume bar** — visual fill showing received vs expected
- **Three stat boxes** — expected / received / estimated missing
- **7-day bar chart** — today's bar highlighted in amber/red so the drop is unmistakable
- **Plain-English explanation** — *"Requests are failing before they reach Leegality — they never hit our servers, so they appear nowhere in your logs as errors"*

### Actions
- **Notify my tech team** — click shows "Tech team notified ✓" (mocked; in production triggers the Nodemailer alert)

---

## Tab 3 — Webhooks

Manage outbound event delivery to client endpoints.

- **3 registered webhooks** with real status: Active / Failing / Inactive
- Failing webhook (`crm.internal.io`) highlighted in red with a warning banner
- Per-webhook: events subscribed, last delivery time, success rate, total deliveries
- **Copy URL**, **Test delivery** (re-trigger), **Delete** — all interactive
- Stats row: total deliveries (24h), delivery success rate, failed deliveries

---

## Tab 4 — Settings

### API Credentials
- View/hide live API key
- **Copy** to clipboard
- **Rotate key** — 2s animation, then warning: *"Old key is now invalid. Update your .env immediately."*
- Expiry warning: *"Key expires in 28 days — rotate soon"*

### Alert Preferences (toggles)
- Email alerts, Slack alerts, Volume drop detection, Latency spike detection, Rate limit warnings
- All toggles are functional — state persists within the session

### Integration Config
- Auto-retry on timeout/rate-limit
- Auto-resolve after successful retry
- Rate limit selector (50 / 100 / 150 / 200 req/min)
- Log retention selector (7 / 30 / 90 / 180 days)

### Danger Zone
- Clear all API logs button (styled separately in red)

---

## Set Up Alerts (Header Button)

Available from any tab via the **"Set up alerts"** button in the top-right.

1. Pick failure rate threshold: 1% / 5% / 10% / 25%
2. Select notification channel — **Email** (real), Slack (mocked), Webhook (mocked)
3. Type your email address → **"Send test alert"** button appears
4. Click it → a real branded HTML email arrives in your inbox via Nodemailer
5. Toggle additional triggers: volume drop >40%, latency spike >3×
6. **Save alerts** — POSTs config to Express API, confirms with animated ✓

### The Test Email Contains
- Leegality branded header
- Incident or test banner
- Grouped incident cards with cause + fix
- Stats row: failed count, threshold, affected endpoint
- **"View Dashboard →"** CTA button

---

## The Incident Story in the Mock Data

The mock data tells a deliberate story so reviewers see the system working end-to-end:

| Time | What Happened |
|---|---|
| ~2h ago | **Auth incident** — 10 `/documents/create` calls fail with 401 (expired token). Alerts panel fires immediately. |
| ~4–5h ago | Timeout + validation errors scattered across endpoints |
| ~6h ago | Latency spike — 4 slow success calls (3–4s each). Trend chart shows the bump. |
| ~7h ago | Rate limit hit on `/sign/invite` |
| Now | 2 pending calls — one stuck for 8 min, one awaiting email delivery |
| All day | `/documents/create` volume 40% below baseline → Gap Detection fires |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite 8 |
| Styling | Tailwind CSS v3 |
| Charts | Recharts |
| Icons | Lucide React |
| Email | Nodemailer (SMTP) |
| API server | Express 5 |
| Date handling | date-fns |
| Dev runner | concurrently |

---

*Built for Leegality · June 2026*

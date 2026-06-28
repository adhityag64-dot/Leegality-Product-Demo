import { subHours, subMinutes, format } from 'date-fns'

const now = new Date()

const ENDPOINTS = [
  '/documents/create',
  '/sign/invite',
  '/documents/status',
  '/webhook/register',
]

const ERROR_TYPES = {
  AUTH: 'auth',
  TIMEOUT: 'timeout',
  VALIDATION: 'validation',
  RATE_LIMIT: 'rate-limit',
  SERVER: 'server',
}

const ERROR_DETAILS = {
  auth: {
    message: 'HTTP 401 Unauthorized — API token rejected by server.',
    likelyCause: 'Your API token has expired or been revoked. Leegality tokens expire every 90 days.',
    suggestedFix: 'Regenerate your API token in Settings → API Keys and update it in your integration.',
    canRetry: false,
  },
  timeout: {
    message: 'HTTP 504 Gateway Timeout — upstream service did not respond within 30s.',
    likelyCause: 'The request took longer than the 30-second gateway timeout. Usually a transient load spike.',
    suggestedFix: 'Retry with exponential backoff. If persists, check your payload size — large documents can slow processing.',
    canRetry: true,
  },
  validation: {
    message: 'HTTP 422 Unprocessable Entity — request body failed schema validation.',
    likelyCause: 'A required field is missing or has an unexpected format. Common culprit: "signerEmail" must be a valid email string.',
    suggestedFix: 'Inspect the request payload below and compare against the API docs. Check for null/undefined signer fields.',
    canRetry: false,
  },
  'rate-limit': {
    message: 'HTTP 429 Too Many Requests — rate limit exceeded.',
    likelyCause: 'Your integration sent more than 100 requests/min on the /sign/invite endpoint.',
    suggestedFix: 'Add a queue with rate-limiting (100 req/min). Use the Retry-After header to back off gracefully.',
    canRetry: true,
  },
  server: {
    message: 'HTTP 500 Internal Server Error — unexpected server-side failure.',
    likelyCause: 'An unexpected error occurred on Leegality servers. Usually transient.',
    suggestedFix: 'Retry after 30 seconds. If this persists for more than 10 minutes, contact Leegality support with the Request ID.',
    canRetry: true,
  },
}

const SAMPLE_PAYLOADS = {
  '/documents/create': `{
  "templateId": "tmpl_8xKj2mN9",
  "title": "Loan Agreement — Raj Mehta",
  "signers": [
    { "name": "Raj Mehta", "email": "raj.mehta@example.com", "role": "borrower" }
  ],
  "fields": { "loanAmount": 250000, "tenure": 36 },
  "metadata": { "refId": "LOAN-2024-00843" }
}`,
  '/sign/invite': `{
  "documentId": "doc_4Lp9qR7s",
  "signerId": "sgn_2Wm8kT3v",
  "channel": "email",
  "message": "Please sign your loan agreement at your earliest convenience.",
  "expiry": "2024-12-31T23:59:59Z"
}`,
  '/documents/status': `{
  "documentId": "doc_9Xr5nK2j",
  "includeAuditTrail": true
}`,
  '/webhook/register': `{
  "url": "https://yourapp.com/webhooks/leegality",
  "events": ["document.signed", "document.viewed", "sign.completed"],
  "secret": "wh_sec_••••••••••••"
}`,
}

let idCounter = 1
function makeId() {
  return `req_${String(idCounter++).padStart(6, '0')}_${Math.random().toString(36).slice(2, 7)}`
}

function latency(base, variance) {
  return Math.round(base + (Math.random() - 0.5) * variance)
}

function makeCall(overrides) {
  const endpoint = overrides.endpoint || ENDPOINTS[Math.floor(Math.random() * ENDPOINTS.length)]
  return {
    id: makeId(),
    timestamp: overrides.timestamp || subMinutes(now, Math.random() * 60 * 24),
    endpoint,
    status: 'success',
    statusCode: 200,
    latency: latency(180, 120),
    errorType: null,
    errorDetails: null,
    requestPayload: SAMPLE_PAYLOADS[endpoint],
    transactionRef: `TXN-${Math.floor(Math.random() * 90000 + 10000)}`,
    resolved: false,
    retrying: false,
    ...overrides,
  }
}

// Build the story: expired-token incident at ~3h ago, cluster of 8 failures
const records = []

// === SUCCESS calls spread across 24h ===
for (let i = 0; i < 42; i++) {
  records.push(makeCall({
    timestamp: subMinutes(now, Math.random() * 60 * 23),
    endpoint: ENDPOINTS[i % 4],
    latency: latency(160, 100),
  }))
}

// A couple slow-but-success (latency spike at ~6h ago)
for (let i = 0; i < 4; i++) {
  records.push(makeCall({
    timestamp: subHours(now, 6 + Math.random() * 0.5),
    endpoint: '/documents/create',
    latency: latency(3800, 600),
  }))
}

// === AUTH INCIDENT — expired token, clustered around 2–3h ago ===
for (let i = 0; i < 8; i++) {
  records.push(makeCall({
    timestamp: subMinutes(now, 120 + i * 4 + Math.random() * 3),
    endpoint: '/documents/create',
    status: 'failed',
    statusCode: 401,
    latency: latency(95, 40),
    errorType: ERROR_TYPES.AUTH,
    errorDetails: ERROR_DETAILS.auth,
  }))
}

// 2 auth failures on /sign/invite same window
for (let i = 0; i < 2; i++) {
  records.push(makeCall({
    timestamp: subMinutes(now, 130 + i * 6),
    endpoint: '/sign/invite',
    status: 'failed',
    statusCode: 401,
    latency: latency(90, 30),
    errorType: ERROR_TYPES.AUTH,
    errorDetails: ERROR_DETAILS.auth,
  }))
}

// === TIMEOUTS — a couple scattered ===
records.push(makeCall({
  timestamp: subHours(now, 5),
  endpoint: '/documents/create',
  status: 'failed',
  statusCode: 504,
  latency: 30012,
  errorType: ERROR_TYPES.TIMEOUT,
  errorDetails: ERROR_DETAILS.timeout,
}))
records.push(makeCall({
  timestamp: subHours(now, 9.5),
  endpoint: '/sign/invite',
  status: 'failed',
  statusCode: 504,
  latency: 30007,
  errorType: ERROR_TYPES.TIMEOUT,
  errorDetails: ERROR_DETAILS.timeout,
}))

// === VALIDATION ERRORS ===
records.push(makeCall({
  timestamp: subHours(now, 4),
  endpoint: '/sign/invite',
  status: 'failed',
  statusCode: 422,
  latency: latency(110, 40),
  errorType: ERROR_TYPES.VALIDATION,
  errorDetails: ERROR_DETAILS.validation,
}))
records.push(makeCall({
  timestamp: subHours(now, 11),
  endpoint: '/documents/create',
  status: 'failed',
  statusCode: 422,
  latency: latency(120, 40),
  errorType: ERROR_TYPES.VALIDATION,
  errorDetails: ERROR_DETAILS.validation,
}))

// === RATE LIMIT ===
records.push(makeCall({
  timestamp: subHours(now, 7),
  endpoint: '/sign/invite',
  status: 'failed',
  statusCode: 429,
  latency: latency(80, 20),
  errorType: ERROR_TYPES.RATE_LIMIT,
  errorDetails: ERROR_DETAILS['rate-limit'],
}))

// === PENDING (slow, no response yet) ===
records.push(makeCall({
  timestamp: subMinutes(now, 8),
  endpoint: '/documents/create',
  status: 'pending',
  statusCode: null,
  latency: null,
  errorType: null,
  errorDetails: {
    message: 'Request in-flight — no response received after 8 minutes.',
    likelyCause: 'The document creation job may be stuck in queue. Large PDF templates can take up to 5 min; beyond that is anomalous.',
    suggestedFix: 'Check document status via GET /documents/status with the transaction ref. If still pending in 15 min, contact support.',
    canRetry: false,
  },
}))
records.push(makeCall({
  timestamp: subMinutes(now, 22),
  endpoint: '/sign/invite',
  status: 'pending',
  statusCode: null,
  latency: null,
  errorType: null,
  errorDetails: {
    message: 'Awaiting delivery confirmation from email provider.',
    likelyCause: 'Email delivery can be delayed by recipient spam filters or provider issues.',
    suggestedFix: 'Wait 10 more minutes. If not delivered, check signer email address and retry.',
    canRetry: true,
  },
}))

// Sort by timestamp descending
records.sort((a, b) => b.timestamp - a.timestamp)

// Build 24h hourly buckets for trend chart
// We seed each hour with a realistic baseline of success calls so rates are meaningful
export function buildTrendData() {
  // Seed: deterministic success call counts per hour (simulates normal traffic pattern)
  // Higher traffic 9am-7pm, lower at night
  const baseSuccessPerHour = [1,0,1,0,1,1,2,3,5,6,7,6,5,6,5,4,5,4,3,4,3,2,2,1]

  const buckets = []
  for (let h = 23; h >= 0; h--) {
    const start = subHours(now, h + 1)
    const end = subHours(now, h)

    // Real records in this window
    const inWindow = records.filter(r => r.timestamp >= start && r.timestamp < end)
    const realFailed = inWindow.filter(r => r.status === 'failed').length
    const realSuccess = inWindow.filter(r => r.status === 'success').length

    // Hour index from oldest (0) to newest (23)
    const idx = 23 - h
    const baseSuccess = baseSuccessPerHour[idx] || 0

    // Use whichever is higher: real success calls or the baseline
    const totalSuccess = Math.max(realSuccess, baseSuccess)
    const total = totalSuccess + realFailed
    const failureRate = total > 0 ? Math.round((realFailed / total) * 100) : 0

    buckets.push({
      hour: format(end, 'HH:mm'),
      label: format(end, 'h a'),       // e.g. "2 PM" for tooltips
      total,
      failed: realFailed,
      success: totalSuccess,
      failureRate,
    })
  }
  return buckets
}

export const INITIAL_RECORDS = records

// ─── Gap Detection baselines ──────────────────────────────────────────────────
// Expected call volumes per endpoint per 3-hour window, based on 7-day average.
// Keyed by window label matching the current time-of-day slot.
export const GAP_BASELINES = [
  {
    endpoint: '/documents/create',
    windowLabel: '9 AM – 12 PM',
    windowHours: [9, 12],
    expected: 200,
    // Simulate today receiving only 120 — a 40% drop (clear gap)
    received: 120,
    sevenDayTrend: [188, 204, 195, 210, 198, 207, 200], // last 7 days
  },
  {
    endpoint: '/sign/invite',
    windowLabel: '9 AM – 12 PM',
    windowHours: [9, 12],
    expected: 155,
    received: 149,
    sevenDayTrend: [150, 158, 152, 161, 147, 155, 155],
  },
  {
    endpoint: '/documents/status',
    windowLabel: '9 AM – 12 PM',
    windowHours: [9, 12],
    expected: 90,
    received: 88,
    sevenDayTrend: [86, 92, 88, 91, 87, 93, 90],
  },
  {
    endpoint: '/webhook/register',
    windowLabel: '9 AM – 12 PM',
    windowHours: [9, 12],
    expected: 12,
    received: 11,
    sevenDayTrend: [11, 13, 12, 12, 11, 13, 12],
  },
]

export function computeGaps(baselines) {
  return baselines.map(b => {
    const missing = b.expected - b.received
    const dropPct = Math.round((missing / b.expected) * 100)
    const severity = dropPct >= 50 ? 'red' : dropPct >= 20 ? 'amber' : 'ok'
    return { ...b, missing: Math.max(0, missing), dropPct: Math.max(0, dropPct), severity }
  })
}

export { ERROR_TYPES, ERROR_DETAILS, ENDPOINTS }

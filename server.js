import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import dotenv from 'dotenv'

dotenv.config()

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = 3001

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

// ─── Nodemailer transporter ───────────────────────────────────────────────────
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

// ─── HTML email template ──────────────────────────────────────────────────────
function buildAlertEmail({ type, threshold, recipientEmail, incidents }) {
  const isTest = type === 'test'
  const subject = isTest
    ? `[Test] Leegality Alert — Integration Health Monitor`
    : `⚠ Action needed — API failure rate exceeded ${threshold}% on your Leegality integration`

  const incidentRows = incidents.map(inc => `
    <tr>
      <td style="padding:10px 16px;border-bottom:1px solid #f1f5f9;">
        <span style="display:inline-block;background:${inc.color};color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:4px;margin-bottom:4px;">${inc.severity}</span>
        <p style="margin:4px 0 2px;font-size:14px;font-weight:600;color:#1e293b;">${inc.title}</p>
        <p style="margin:0;font-size:13px;color:#64748b;"><strong>Likely cause:</strong> ${inc.cause}</p>
        <p style="margin:2px 0 0;font-size:13px;color:#64748b;"><strong>Fix:</strong> ${inc.fix}</p>
      </td>
    </tr>
  `).join('')

  const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })

  return {
    subject,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background:#f8f9fc;font-family:'Inter',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#4f46e5;border-radius:12px 12px 0 0;padding:24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="display:inline-flex;align-items:center;gap:10px;">
                      <div style="width:36px;height:36px;background:rgba(255,255,255,0.2);border-radius:8px;display:inline-block;text-align:center;line-height:36px;font-size:18px;">📋</div>
                      <span style="color:#fff;font-size:18px;font-weight:700;margin-left:10px;">Leegality</span>
                      <span style="color:rgba(255,255,255,0.5);margin:0 6px;">/</span>
                      <span style="color:rgba(255,255,255,0.8);font-size:14px;">Integration Health</span>
                    </div>
                  </td>
                  <td align="right">
                    ${isTest
                      ? '<span style="background:rgba(255,255,255,0.2);color:#fff;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px;">TEST ALERT</span>'
                      : '<span style="background:#ef4444;color:#fff;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px;">⚠ INCIDENT</span>'
                    }
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Alert banner -->
          <tr>
            <td style="background:${isTest ? '#fffbeb' : '#fef2f2'};border-left:4px solid ${isTest ? '#f59e0b' : '#ef4444'};padding:16px 32px;">
              <p style="margin:0;font-size:15px;font-weight:700;color:${isTest ? '#92400e' : '#991b1b'};">
                ${isTest
                  ? '🧪 This is a test alert — your alert setup is working correctly'
                  : `🚨 API failure rate exceeded your ${threshold}% threshold`
                }
              </p>
              <p style="margin:4px 0 0;font-size:13px;color:${isTest ? '#b45309' : '#b91c1c'};">
                Detected at ${now} IST
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:24px 32px 16px;">
              <p style="margin:0 0 16px;font-size:14px;color:#475569;">
                ${isTest
                  ? 'Here\'s what a real alert email would look like. The incidents below are sample data from your dashboard.'
                  : `The following issues were detected on your Leegality integration and require immediate attention.`
                }
              </p>

              <!-- Incidents table -->
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;margin-bottom:20px;">
                <tr>
                  <td style="background:#f8fafc;padding:10px 16px;border-bottom:1px solid #e2e8f0;">
                    <span style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">Active Incidents</span>
                  </td>
                </tr>
                ${incidentRows || `
                  <tr>
                    <td style="padding:16px;font-size:13px;color:#94a3b8;text-align:center;">
                      No active incidents — integration is healthy.
                    </td>
                  </tr>
                `}
              </table>

              <!-- Stats row -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
                <tr>
                  ${[
                    { label: 'Failed Calls', value: isTest ? '10' : incidents.reduce((s, i) => s + (i.count || 0), 0).toString(), color: '#ef4444' },
                    { label: 'Failure Rate', value: isTest ? `${threshold}%` : `${threshold}%+`, color: '#f59e0b' },
                    { label: 'Affected Endpoint', value: '/documents/create', color: '#6366f1' },
                  ].map(s => `
                    <td width="33%" style="text-align:center;padding:12px 8px;background:#f8fafc;border-radius:8px;margin:0 4px;">
                      <p style="margin:0;font-size:20px;font-weight:800;color:${s.color};">${s.value}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#94a3b8;">${s.label}</p>
                    </td>
                  `).join('<td width="8px"></td>')}
                </tr>
              </table>

              <!-- CTA -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 24px;">
                    <a href="http://localhost:5173"
                       style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;">
                      View Dashboard →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 12px 12px;padding:16px 32px;">
              <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">
                You're receiving this because you configured alerts for <strong>${recipientEmail}</strong>
                when failure rate exceeds <strong>${threshold}%</strong>.
                <br/>Leegality Integration Health Monitor · <a href="#" style="color:#6366f1;text-decoration:none;">Manage alerts</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `,
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, smtp: !!process.env.SMTP_USER })
})

// Save alert config (stores in memory for demo)
let savedAlertConfig = null
app.post('/api/alerts/save', (req, res) => {
  const { email, threshold, channels, triggers } = req.body
  if (!email) return res.status(400).json({ error: 'Email is required' })
  savedAlertConfig = { email, threshold, channels, triggers, savedAt: new Date() }
  console.log(`[Alerts] Config saved for ${email} at ${threshold}% threshold`)
  res.json({ ok: true, message: 'Alert configuration saved' })
})

// Send a test alert email RIGHT NOW
app.post('/api/alerts/test', async (req, res) => {
  const { email, threshold } = req.body

  if (!email) return res.status(400).json({ error: 'Email is required' })
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return res.status(503).json({ error: 'SMTP not configured. Add SMTP_USER and SMTP_PASS to .env' })
  }

  const incidents = [
    {
      severity: 'Critical',
      color: '#ef4444',
      title: '10 Document Creation calls failed — expired API token (401)',
      cause: 'Your API token has expired. Leegality tokens expire every 90 days.',
      fix: 'Regenerate your API token in Settings → API Keys and update your integration.',
      count: 10,
    },
    {
      severity: 'Warning',
      color: '#f59e0b',
      title: 'Call volume dropped 40% vs same window yesterday',
      cause: 'Your integration may have stopped sending requests — silent failure risk.',
      fix: 'Check your application servers and upstream integration health.',
      count: 0,
    },
  ]

  try {
    const transporter = createTransporter()
    await transporter.verify()

    const { subject, html } = buildAlertEmail({
      type: 'test',
      threshold,
      recipientEmail: email,
      incidents,
    })

    const info = await transporter.sendMail({
      from: `"Leegality Alerts" <${process.env.SMTP_USER}>`,
      to: email,
      subject,
      html,
    })

    console.log(`[Alerts] Test email sent to ${email} — Message ID: ${info.messageId}`)
    res.json({ ok: true, messageId: info.messageId })
  } catch (err) {
    console.error('[Alerts] Email send failed:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// Trigger a real alert (called when failure rate crosses threshold)
app.post('/api/alerts/trigger', async (req, res) => {
  const { email, threshold, failureRate, incidents } = req.body

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return res.status(503).json({ error: 'SMTP not configured' })
  }

  try {
    const transporter = createTransporter()
    const { subject, html } = buildAlertEmail({ type: 'incident', threshold, recipientEmail: email, incidents })

    const info = await transporter.sendMail({
      from: `"Leegality Alerts" <${process.env.SMTP_USER}>`,
      to: email,
      subject,
      html,
    })

    console.log(`[Alerts] Incident email sent to ${email} — ${failureRate}% failure rate`)
    res.json({ ok: true, messageId: info.messageId })
  } catch (err) {
    console.error('[Alerts] Trigger failed:', err.message)
    res.status(500).json({ error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(`\n🚀 Leegality API server running on http://localhost:${PORT}`)
  console.log(`📧 SMTP configured: ${process.env.SMTP_USER ? `✅ ${process.env.SMTP_USER}` : '❌ Missing — add to .env'}`)
})

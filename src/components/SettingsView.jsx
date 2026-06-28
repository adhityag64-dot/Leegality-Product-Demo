import { useState } from 'react'
import { Key, Eye, EyeOff, RefreshCw, Copy, CheckCircle, Shield, Bell, Clock, Trash2, Plus } from 'lucide-react'

function Toggle({ value, onChange }) {
  return (
    <button
      onClick={() => onChange(!value)}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        width: '44px',
        height: '24px',
        borderRadius: '9999px',
        border: 'none',
        cursor: 'pointer',
        backgroundColor: value ? '#4f46e5' : '#cbd5e1',
        transition: 'background-color 0.2s ease',
        flexShrink: 0,
        padding: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: '3px',
          left: value ? '23px' : '3px',
          width: '18px',
          height: '18px',
          borderRadius: '9999px',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          transition: 'left 0.2s ease',
        }}
      />
    </button>
  )
}

function Section({ title, desc, children }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {desc && <p className="text-xs text-slate-500 mt-0.5">{desc}</p>}
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </div>
  )
}

function Row({ label, desc, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {desc && <p className="text-xs text-slate-400 mt-0.5">{desc}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

export default function SettingsView() {
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState(false)
  const [rotated, setRotated] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [apiKey] = useState('lg_live_k3yXmP9rT2vN8wQ4jF6hD1sA0uC5bE7')

  const [settings, setSettings] = useState({
    emailAlerts: true,
    slackAlerts: false,
    retryEnabled: true,
    autoResolve: false,
    rateLimitWarn: true,
    volumeDrop: true,
    latencySpike: false,
    retentionDays: '30',
    rateLimit: '100',
  })

  const set = (k, v) => setSettings(prev => ({ ...prev, [k]: v }))

  const copyKey = () => {
    navigator.clipboard?.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const rotateKey = () => {
    setRotating(true)
    setTimeout(() => { setRotating(false); setRotated(true) }, 2000)
  }

  const maskedKey = apiKey.slice(0, 10) + '••••••••••••••••••••' + apiKey.slice(-4)

  return (
    <div className="space-y-6 mt-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">Settings</h2>
        <p className="text-sm text-slate-500 mt-0.5">Manage your API credentials, alert preferences, and integration config.</p>
      </div>

      {/* API Keys */}
      <Section title="API Credentials" desc="Your live API key for authenticating Leegality API requests.">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Live API Key</label>
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
              <Key className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <code className="text-sm text-slate-700 font-mono flex-1 truncate">
                {rotated ? '⚠ Key rotated — update your integration now' : showKey ? apiKey : maskedKey}
              </code>
              <button onClick={() => setShowKey(p => !p)} className="text-slate-400 hover:text-slate-600">
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button onClick={copyKey} className="p-2.5 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 text-slate-500 transition-colors" title="Copy">
              {copied ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>
            <button onClick={rotateKey} disabled={rotating || rotated} className="flex items-center gap-1.5 px-3 py-2.5 border border-slate-200 bg-white rounded-lg hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-slate-600 text-sm font-medium transition-colors disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 ${rotating ? 'animate-spin' : ''}`} />
              {rotating ? 'Rotating…' : rotated ? 'Rotated' : 'Rotate key'}
            </button>
          </div>
          {rotated && (
            <p className="text-xs text-red-600 mt-2 font-medium flex items-center gap-1">
              <Shield className="w-3 h-3" /> Old key is now invalid. Copy the new key and update your .env immediately.
            </p>
          )}
          <p className="text-xs text-slate-400 mt-2">Key created 62 days ago — expires in 28 days. <span className="text-amber-600 font-medium">Rotate soon.</span></p>
        </div>
      </Section>

      {/* Alert preferences */}
      <Section title="Alert Preferences" desc="Control when and how you get notified about API issues.">
        <Row label="Email alerts" desc="Send failure alerts to adhityaganesh49@gmail.com">
          <Toggle value={settings.emailAlerts} onChange={v => set('emailAlerts', v)} />
        </Row>
        <Row label="Slack alerts" desc="Post to #leegality-alerts channel">
          <Toggle value={settings.slackAlerts} onChange={v => set('slackAlerts', v)} />
        </Row>
        <Row label="Volume drop detection" desc="Alert when call volume drops 40% vs prior period">
          <Toggle value={settings.volumeDrop} onChange={v => set('volumeDrop', v)} />
        </Row>
        <Row label="Latency spike detection" desc="Alert when avg latency exceeds 3× the 7-day baseline">
          <Toggle value={settings.latencySpike} onChange={v => set('latencySpike', v)} />
        </Row>
        <Row label="Rate limit warnings" desc="Alert before you hit the rate limit ceiling">
          <Toggle value={settings.rateLimitWarn} onChange={v => set('rateLimitWarn', v)} />
        </Row>
      </Section>

      {/* Integration config */}
      <Section title="Integration Config" desc="Runtime behaviour of your API integration.">
        <Row label="Auto-retry on timeout / rate-limit" desc="Automatically retry idempotency-safe failed calls with backoff">
          <Toggle value={settings.retryEnabled} onChange={v => set('retryEnabled', v)} />
        </Row>
        <Row label="Auto-resolve after successful retry" desc="Mark a failure as resolved when its retry succeeds">
          <Toggle value={settings.autoResolve} onChange={v => set('autoResolve', v)} />
        </Row>
        <Row label="Rate limit (req/min)" desc="Your current tier allows up to 200/min">
          <select
            value={settings.rateLimit}
            onChange={e => set('rateLimit', e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {['50', '100', '150', '200'].map(v => <option key={v} value={v}>{v} req/min</option>)}
          </select>
        </Row>
        <Row label="Log retention" desc="How long API call logs are stored">
          <select
            value={settings.retentionDays}
            onChange={e => set('retentionDays', e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {['7', '30', '90', '180'].map(v => <option key={v} value={v}>{v} days</option>)}
          </select>
        </Row>
      </Section>

      {/* Danger zone */}
      <div className="bg-white border border-red-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-red-100 bg-red-50">
          <h3 className="text-sm font-semibold text-red-800">Danger Zone</h3>
          <p className="text-xs text-red-600 mt-0.5">These actions are irreversible.</p>
        </div>
        <div className="p-6">
          <Row label="Clear all API logs" desc="Permanently delete all call log history. Cannot be undone.">
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
              Clear logs
            </button>
          </Row>
        </div>
      </div>
    </div>
  )
}

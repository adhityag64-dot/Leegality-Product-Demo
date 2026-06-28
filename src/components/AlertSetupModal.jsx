import { useState } from 'react'
import { X, Bell, Mail, MessageSquare, Webhook, CheckCircle, ChevronRight, Send, Loader2, AlertTriangle } from 'lucide-react'

const CHANNELS = [
  { id: 'email', label: 'Email', icon: Mail, placeholder: 'you@company.com', desc: 'Instant email alerts via Nodemailer SMTP' },
  { id: 'slack', label: 'Slack', icon: MessageSquare, placeholder: '#alerts or @username', desc: 'Post to a channel or DM via Slack webhook' },
  { id: 'webhook', label: 'Webhook', icon: Webhook, placeholder: 'https://your-app.com/webhooks/leegality', desc: 'HTTP POST to your endpoint with full event payload' },
]

const THRESHOLDS = [
  { value: '1', label: '1% — ultra-sensitive' },
  { value: '5', label: '5% — recommended' },
  { value: '10', label: '10% — standard' },
  { value: '25', label: '25% — high tolerance' },
]

const API = ''

export default function AlertSetupModal({ onClose }) {
  const [selectedChannels, setSelectedChannels] = useState(['email'])
  const [channelValues, setChannelValues] = useState({})
  const [threshold, setThreshold] = useState('5')
  const [includeVolumeDrop, setIncludeVolumeDrop] = useState(true)
  const [includeLatency, setIncludeLatency] = useState(false)

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [testState, setTestState] = useState('idle') // idle | sending | sent | error
  const [testError, setTestError] = useState('')
  const [smtpMissing, setSmtpMissing] = useState(false)

  const emailValue = channelValues['email'] || ''
  const emailSelected = selectedChannels.includes('email')

  const toggleChannel = (id) => {
    setSelectedChannels(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await fetch(`${API}/api/alerts/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailValue,
          threshold,
          channels: selectedChannels,
          triggers: { volumeDrop: includeVolumeDrop, latencySpike: includeLatency },
        }),
      })
    } catch (_) { /* server may not be up in pure UI mode */ }
    setSaving(false)
    setSaved(true)
    setTimeout(onClose, 1600)
  }

  const handleTestAlert = async () => {
    if (!emailValue) return
    setTestState('sending')
    setTestError('')
    setSmtpMissing(false)
    try {
      const res = await fetch(`${API}/api/alerts/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailValue, threshold }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.error?.includes('SMTP')) {
          setSmtpMissing(true)
          setTestState('error')
        } else {
          setTestError(data.error || 'Send failed')
          setTestState('error')
        }
      } else {
        setTestState('sent')
      }
    } catch (err) {
      setTestError('Cannot reach API server. Is it running on port 3001?')
      setTestState('error')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-6 py-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-white font-semibold text-base">Set up alerts</h2>
                <p className="text-brand-200 text-xs mt-0.5">Never be blindsided by API failures again</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

          {/* Threshold */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
              Alert when failure rate exceeds
            </label>
            <div className="grid grid-cols-2 gap-2">
              {THRESHOLDS.map(t => (
                <button
                  key={t.value}
                  onClick={() => setThreshold(t.value)}
                  className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-all ${
                    threshold === t.value
                      ? 'border-brand-500 bg-brand-50 text-brand-700 font-medium ring-1 ring-brand-200'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Channels */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
              Notify via
            </label>
            <div className="space-y-2">
              {CHANNELS.map(ch => {
                const Icon = ch.icon
                const active = selectedChannels.includes(ch.id)
                return (
                  <div key={ch.id} className={`rounded-xl border transition-all ${active ? 'border-brand-200 bg-brand-50/50' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-3 p-3 cursor-pointer" onClick={() => toggleChannel(ch.id)}>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${active ? 'bg-brand-100' : 'bg-slate-100'}`}>
                        <Icon className={`w-4 h-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-700">{ch.label}</p>
                        <p className="text-xs text-slate-400">{ch.desc}</p>
                      </div>
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${active ? 'bg-brand-600 border-brand-600' : 'border-slate-300'}`}>
                        {active && <div className="w-2 h-2 bg-white rounded-sm" />}
                      </div>
                    </div>

                    {active && (
                      <div className="px-3 pb-3 space-y-2">
                        <input
                          type={ch.id === 'email' ? 'email' : 'text'}
                          placeholder={ch.placeholder}
                          value={channelValues[ch.id] || ''}
                          onChange={e => setChannelValues(prev => ({ ...prev, [ch.id]: e.target.value }))}
                          className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent placeholder:text-slate-300"
                        />

                        {/* Test email button — only for email channel */}
                        {ch.id === 'email' && emailValue && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={handleTestAlert}
                              disabled={testState === 'sending' || testState === 'sent'}
                              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                                testState === 'sent'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : testState === 'error'
                                  ? 'bg-red-50 border-red-200 text-red-600'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-700'
                              } disabled:opacity-60`}
                            >
                              {testState === 'sending' && <Loader2 className="w-3 h-3 animate-spin" />}
                              {testState === 'sent' && <CheckCircle className="w-3 h-3" />}
                              {testState === 'idle' && <Send className="w-3 h-3" />}
                              {testState === 'error' && <AlertTriangle className="w-3 h-3" />}

                              {testState === 'idle' && 'Send test alert'}
                              {testState === 'sending' && 'Sending…'}
                              {testState === 'sent' && 'Test email sent! Check your inbox'}
                              {testState === 'error' && 'Send failed — retry'}
                            </button>

                            {testState === 'sent' && (
                              <span className="text-xs text-slate-400">to {emailValue}</span>
                            )}
                          </div>
                        )}

                        {/* SMTP missing warning */}
                        {smtpMissing && (
                          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700">
                              <strong>SMTP not configured.</strong> Copy <code className="bg-amber-100 px-1 rounded">.env.example</code> to <code className="bg-amber-100 px-1 rounded">.env</code> and add your SMTP credentials, then restart the server.
                            </p>
                          </div>
                        )}

                        {/* Generic error */}
                        {testState === 'error' && !smtpMissing && testError && (
                          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{testError}</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Additional triggers */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
              Also alert on
            </label>
            <div className="space-y-2">
              {[
                { id: 'volume', label: 'Call volume drop > 40%', sub: 'Catch silent upstream failures in your integration', value: includeVolumeDrop, toggle: () => setIncludeVolumeDrop(p => !p) },
                { id: 'latency', label: 'Latency spike > 3× normal', sub: 'Detect degradation before it becomes downtime', value: includeLatency, toggle: () => setIncludeLatency(p => !p) },
              ].map(item => (
                <label key={item.id} className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:border-slate-300 transition-colors">
                  <div
                    onClick={item.toggle}
                    className={`mt-0.5 w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors cursor-pointer ${item.value ? 'bg-brand-600 border-brand-600' : 'border-slate-300'}`}
                  >
                    {item.value && <div className="w-2 h-2 bg-white rounded-sm" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{item.label}</p>
                    <p className="text-xs text-slate-400">{item.sub}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-4 flex items-center justify-between bg-slate-50">
          <p className="text-xs text-slate-400">
            Powered by <span className="font-medium text-slate-600">Nodemailer</span> · SMTP configurable
          </p>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || saved}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all disabled:opacity-70 ${
                saved ? 'bg-emerald-500 text-white' : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saved && <CheckCircle className="w-4 h-4" />}
              {!saving && !saved && <ChevronRight className="w-4 h-4" />}
              {saving ? 'Saving…' : saved ? 'Saved!' : 'Save alerts'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

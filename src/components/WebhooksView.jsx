import { useState } from 'react'
import { Webhook, CheckCircle2, XCircle, Clock, Plus, Trash2, RefreshCw, Copy, Globe } from 'lucide-react'

const INITIAL_WEBHOOKS = [
  {
    id: 'wh_001',
    url: 'https://yourapp.com/webhooks/leegality',
    events: ['document.signed', 'document.viewed', 'sign.completed'],
    status: 'active',
    lastDelivery: '2 min ago',
    successRate: '98.4%',
    deliveries: 243,
  },
  {
    id: 'wh_002',
    url: 'https://crm.internal.io/hooks/leegality-docs',
    events: ['document.signed'],
    status: 'failing',
    lastDelivery: '3 hours ago',
    successRate: '41.2%',
    deliveries: 17,
  },
  {
    id: 'wh_003',
    url: 'https://n8n.mycompany.com/webhook/b7c2d3e4',
    events: ['sign.completed', 'document.expired'],
    status: 'inactive',
    lastDelivery: '7 days ago',
    successRate: '100%',
    deliveries: 8,
  },
]

const EVENT_BADGE_COLORS = {
  'document.signed': 'bg-emerald-50 text-emerald-700',
  'document.viewed': 'bg-brand-50 text-brand-700',
  'sign.completed': 'bg-purple-50 text-purple-700',
  'document.expired': 'bg-amber-50 text-amber-700',
}

function StatusDot({ status }) {
  const cfg = {
    active: { color: 'bg-emerald-500', label: 'Active', text: 'text-emerald-700' },
    failing: { color: 'bg-red-500 animate-pulse', label: 'Failing', text: 'text-red-600' },
    inactive: { color: 'bg-slate-300', label: 'Inactive', text: 'text-slate-500' },
  }[status]
  return (
    <span className={`flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full ${cfg.color}`} />
      {cfg.label}
    </span>
  )
}

export default function WebhooksView() {
  const [webhooks, setWebhooks] = useState(INITIAL_WEBHOOKS)
  const [copiedId, setCopiedId] = useState(null)

  const copy = (text, id) => {
    navigator.clipboard?.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  const remove = (id) => setWebhooks(prev => prev.filter(w => w.id !== id))

  return (
    <div className="space-y-6 mt-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Webhooks</h2>
          <p className="text-sm text-slate-500 mt-0.5">Leegality pushes real-time events to your endpoints when document activity occurs.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          Add endpoint
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total deliveries (24h)', value: '268', icon: Globe, color: 'text-brand-600 bg-brand-50' },
          { label: 'Delivery success rate', value: '94.8%', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Failed deliveries', value: '14', icon: XCircle, color: 'text-red-500 bg-red-50' },
        ].map(stat => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center`}>
                <Icon size={16} />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-800">{stat.value}</p>
                <p className="text-xs text-slate-500">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Webhook list */}
      <div className="space-y-3">
        {webhooks.map(wh => (
          <div
            key={wh.id}
            className={`bg-white border rounded-xl p-5 shadow-sm ${wh.status === 'failing' ? 'border-red-200 ring-1 ring-red-100' : 'border-slate-200'}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${wh.status === 'failing' ? 'bg-red-50' : 'bg-slate-100'}`}>
                  <Webhook className={`w-4 h-4 ${wh.status === 'failing' ? 'text-red-500' : 'text-slate-500'}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <code className="text-sm font-mono text-slate-700 truncate">{wh.url}</code>
                    <button onClick={() => copy(wh.url, wh.id)} className="flex-shrink-0 p-1 hover:bg-slate-100 rounded text-slate-400">
                      {copiedId === wh.id ? <span className="text-emerald-500 text-xs">✓</span> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {wh.events.map(ev => (
                      <span key={ev} className={`text-xs px-2 py-0.5 rounded-full font-medium ${EVENT_BADGE_COLORS[ev] || 'bg-slate-100 text-slate-600'}`}>
                        {ev}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Last delivery: {wh.lastDelivery}</span>
                    <span>Success rate: <span className={`font-semibold ${parseFloat(wh.successRate) < 80 ? 'text-red-500' : 'text-emerald-600'}`}>{wh.successRate}</span></span>
                    <span>{wh.deliveries} total</span>
                  </div>
                  {wh.status === 'failing' && (
                    <p className="text-xs text-red-600 mt-2 font-medium">
                      ⚠ Endpoint is returning 5xx errors. Deliveries are being retried with exponential backoff.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <StatusDot status={wh.status} />
                <button className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors" title="Test delivery">
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => remove(wh.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Remove">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {webhooks.length === 0 && (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
          <Webhook className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium text-sm">No webhooks configured</p>
          <p className="text-slate-400 text-xs mt-1">Add an endpoint to receive real-time document events.</p>
        </div>
      )}
    </div>
  )
}

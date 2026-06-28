import { useState, useMemo } from 'react'
import { X, RefreshCw, KeyRound, Clock, TrendingDown, Zap, ChevronRight } from 'lucide-react'

function Alert({ alert, onDismiss, onRetryBatch }) {
  const [retrying, setRetrying] = useState(false)
  const [retried, setRetried] = useState(false)

  const handleRetry = () => {
    setRetrying(true)
    onRetryBatch(alert.ids)
    setTimeout(() => {
      setRetrying(false)
      setRetried(true)
    }, 2400)
  }

  const severityStyles = {
    red: {
      border: 'border-red-200',
      bg: 'bg-red-50',
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      titleColor: 'text-red-900',
      badge: 'bg-red-100 text-red-700',
      retryBtn: 'bg-red-600 hover:bg-red-700 text-white',
    },
    amber: {
      border: 'border-amber-200',
      bg: 'bg-amber-50',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      titleColor: 'text-amber-900',
      badge: 'bg-amber-100 text-amber-700',
      retryBtn: 'bg-amber-600 hover:bg-amber-700 text-white',
    },
  }
  const s = severityStyles[alert.severity]
  const Icon = alert.icon

  return (
    <div className={`rounded-xl border ${s.border} ${s.bg} p-4 relative group`}>
      <button
        onClick={() => onDismiss(alert.id)}
        className="absolute top-3 right-3 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-black/10 transition-all text-slate-500"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex items-start gap-3 pr-6">
        <div className={`w-8 h-8 rounded-lg ${s.iconBg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
          <Icon className={`w-4 h-4 ${s.iconColor}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${s.badge}`}>
              {alert.severity === 'red' ? 'Critical' : 'Warning'}
            </span>
            {alert.count && (
              <span className="text-xs text-slate-500">{alert.count} occurrences</span>
            )}
          </div>
          <p className={`text-sm font-semibold ${s.titleColor} leading-snug mb-1`}>
            {alert.title}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed mb-3">
            <span className="font-medium text-slate-700">Likely cause:</span> {alert.cause}
            {' · '}
            <span className="font-medium text-slate-700">Fix:</span> {alert.fix}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            {alert.canRetry && !retried && (
              <button
                onClick={handleRetry}
                disabled={retrying}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all disabled:opacity-60 ${s.retryBtn}`}
              >
                <RefreshCw className={`w-3 h-3 ${retrying ? 'animate-spin' : ''}`} />
                {retrying ? 'Retrying…' : `Retry all (${alert.ids?.length || alert.count})`}
              </button>
            )}
            {retried && (
              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                <ChevronRight className="w-3 h-3" /> Retries dispatched — check log below
              </span>
            )}
            <button className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2 transition-colors">
              View affected calls
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AlertsPanel({ records, dismissed, onDismiss, onRetryBatch }) {
  const alerts = useMemo(() => {
    const now = new Date()
    const last1h = records.filter(r => {
      const cutoff = new Date(now.getTime() - 60 * 60 * 1000)
      return r.timestamp >= cutoff && !r.resolved
    })

    const authFails = last1h.filter(r => r.status === 'failed' && r.errorType === 'auth')
    const timeoutFails = last1h.filter(r => r.status === 'failed' && r.errorType === 'timeout')
    const rateLimitFails = last1h.filter(r => r.status === 'failed' && r.errorType === 'rate-limit')
    const pending = last1h.filter(r => r.status === 'pending')

    const result = []

    if (authFails.length > 0) {
      result.push({
        id: 'alert-auth',
        severity: 'red',
        icon: KeyRound,
        title: `${authFails.length} Document Creation call${authFails.length > 1 ? 's' : ''} failed in the last hour — expired API token (401)`,
        cause: 'Your API token has expired. Leegality tokens expire every 90 days.',
        fix: 'Regenerate your API token in Settings → API Keys and update it in your integration.',
        count: authFails.length,
        ids: authFails.map(r => r.id),
        canRetry: false,
      })
    }

    // Latency alert (4× normal)
    const successCalls = records.filter(r => r.status === 'success' && r.latency != null)
    const last7d = successCalls.filter(r => {
      const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      return r.timestamp >= cutoff
    })
    const last1hSuccess = successCalls.filter(r => {
      const cutoff = new Date(now.getTime() - 60 * 60 * 1000)
      return r.timestamp >= cutoff
    })
    if (last1hSuccess.length > 0 && last7d.length > 0) {
      const avg7d = last7d.reduce((s, r) => s + r.latency, 0) / last7d.length
      const avg1h = last1hSuccess.reduce((s, r) => s + r.latency, 0) / last1hSuccess.length
      if (avg1h > avg7d * 2.5) {
        result.push({
          id: 'alert-latency',
          severity: 'amber',
          icon: Clock,
          title: `Document creation latency is ${(avg1h / avg7d).toFixed(1)}× your 7-day normal`,
          cause: 'Unusually high server processing time — possibly large PDF templates or a platform load spike.',
          fix: 'Check template size and retry. If persists, contact Leegality support.',
          count: null,
          ids: [],
          canRetry: false,
        })
      }
    }

    // Volume drop alert
    const yesterday1h = records.filter(r => {
      const start = new Date(now.getTime() - 25 * 60 * 60 * 1000)
      const end = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      return r.timestamp >= start && r.timestamp < end
    })
    if (yesterday1h.length > 0) {
      const todayCount = last1h.length
      const yesterdayCount = yesterday1h.length
      const drop = ((yesterdayCount - todayCount) / yesterdayCount) * 100
      if (drop >= 30 && yesterdayCount >= 3) {
        result.push({
          id: 'alert-volume',
          severity: 'amber',
          icon: TrendingDown,
          title: `Expected call volume dropped ${Math.round(drop)}% vs same window yesterday`,
          cause: 'Your integration may have stopped sending requests — this is a silent failure risk.',
          fix: 'Check your application servers and integration health. Silent drops often mean upstream errors in your own system.',
          count: null,
          ids: [],
          canRetry: false,
        })
      }
    }

    if (rateLimitFails.length > 0) {
      result.push({
        id: 'alert-ratelimit',
        severity: 'amber',
        icon: Zap,
        title: `Rate limit hit ${rateLimitFails.length} time${rateLimitFails.length > 1 ? 's' : ''} — /sign/invite exceeding 100 req/min`,
        cause: 'Your integration sends invite bursts that exceed the per-minute rate limit.',
        fix: 'Add a request queue with rate-limiting. Use the Retry-After header value for backoff.',
        count: rateLimitFails.length,
        ids: rateLimitFails.map(r => r.id),
        canRetry: true,
      })
    }

    return result
  }, [records])

  const visible = alerts.filter(a => !dismissed.has(a.id))

  if (visible.length === 0) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          Needs Attention
          <span className="text-xs font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
            {visible.length}
          </span>
        </h2>
        <button
          onClick={() => visible.forEach(a => onDismiss(a.id))}
          className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
        >
          Dismiss all
        </button>
      </div>
      <div className="space-y-2">
        {visible.map(alert => (
          <Alert
            key={alert.id}
            alert={alert}
            onDismiss={onDismiss}
            onRetryBatch={onRetryBatch}
          />
        ))}
      </div>
    </div>
  )
}

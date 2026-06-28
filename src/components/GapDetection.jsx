import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Bell, Info } from 'lucide-react'

// Mini bar comparing expected vs actual
function VolumeBar({ expected, received, severity }) {
  const pct = Math.min(100, Math.round((received / expected) * 100))
  const barColor = severity === 'red' ? 'bg-red-500' : severity === 'amber' ? 'bg-amber-400' : 'bg-emerald-500'
  const trackColor = severity === 'red' ? 'bg-red-100' : severity === 'amber' ? 'bg-amber-100' : 'bg-emerald-100'

  return (
    <div className="space-y-1">
      <div className={`w-full h-2 rounded-full ${trackColor} overflow-hidden`}>
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-slate-400">
        <span>{received} received</span>
        <span>{expected} expected</span>
      </div>
    </div>
  )
}

// Sparkline using tiny SVG bars (7-day trend)
function Sparkline({ data, highlight }) {
  const max = Math.max(...data)
  const w = 6
  const gap = 3
  const h = 24
  const total = data.length * w + (data.length - 1) * gap

  return (
    <svg width={total} height={h} className="flex-shrink-0">
      {data.map((v, i) => {
        const barH = Math.max(2, Math.round((v / max) * h))
        const x = i * (w + gap)
        const isLast = i === data.length - 1
        return (
          <rect
            key={i}
            x={x}
            y={h - barH}
            width={w}
            height={barH}
            rx={1.5}
            fill={isLast && highlight ? (highlight === 'red' ? '#ef4444' : '#f59e0b') : '#e2e8f0'}
          />
        )
      })}
    </svg>
  )
}

function GapRow({ gap, defaultOpen = false, onViewWindow }) {
  const [expanded, setExpanded] = useState(defaultOpen)
  const [notified, setNotified] = useState(false)

  const severityConfig = {
    red: {
      border: 'border-red-200',
      bg: 'bg-red-50',
      headerBg: 'bg-red-50',
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      badge: 'bg-red-100 text-red-700',
      badgeLabel: 'Severe',
      titleColor: 'text-red-900',
      missingColor: 'text-red-600',
    },
    amber: {
      border: 'border-amber-200',
      bg: 'bg-amber-50/60',
      headerBg: 'bg-amber-50',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      badge: 'bg-amber-100 text-amber-700',
      badgeLabel: 'Moderate',
      titleColor: 'text-amber-900',
      missingColor: 'text-amber-600',
    },
  }[gap.severity]

  return (
    <div className={`rounded-xl border ${severityConfig.border} overflow-hidden`}>
      {/* Header row — always visible */}
      <button
        className={`w-full text-left px-5 py-4 ${severityConfig.headerBg} flex items-center gap-4`}
        onClick={() => setExpanded(p => !p)}
      >
        <div className={`w-9 h-9 rounded-lg ${severityConfig.iconBg} flex items-center justify-center flex-shrink-0`}>
          <AlertTriangle className={`w-4.5 h-4.5 ${severityConfig.iconColor}`} size={18} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${severityConfig.badge}`}>
              {severityConfig.badgeLabel} — {gap.dropPct}% drop
            </span>
            <code className="text-xs bg-white/70 text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-mono">
              {gap.endpoint}
            </code>
          </div>
          <p className={`text-sm font-semibold ${severityConfig.titleColor} leading-snug`}>
            Possible missing calls —{' '}
            <span className={`${severityConfig.missingColor}`}>~{gap.missing} calls unaccounted for</span>
            {' '}in the {gap.windowLabel} window
          </p>
        </div>

        {/* Sparkline preview */}
        <div className="hidden sm:flex items-end gap-2 flex-shrink-0">
          <Sparkline data={gap.sevenDayTrend} highlight={gap.severity} />
        </div>

        <div className="flex-shrink-0 text-slate-400">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className={`px-5 pb-5 pt-3 ${severityConfig.bg} border-t ${severityConfig.border} space-y-4`}>

          {/* Expected vs actual bar */}
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Volume comparison — {gap.windowLabel}
            </p>
            <VolumeBar expected={gap.expected} received={gap.received} severity={gap.severity} />
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Expected (7-day avg)', value: `~${gap.expected}`, color: 'text-slate-700' },
              { label: 'Received today', value: gap.received, color: 'text-slate-700' },
              { label: 'Estimated missing', value: `~${gap.missing}`, color: severityConfig.missingColor },
            ].map(s => (
              <div key={s.label} className="bg-white/80 rounded-lg px-3 py-2.5 text-center border border-white">
                <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-slate-400 leading-tight mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* 7-day sparkline labelled */}
          <div className="bg-white/80 rounded-lg px-4 py-3 border border-white">
            <p className="text-xs font-semibold text-slate-500 mb-2">7-day call volume trend</p>
            <div className="flex items-end gap-1.5">
              {gap.sevenDayTrend.map((v, i) => {
                const isToday = i === gap.sevenDayTrend.length - 1
                const max = Math.max(...gap.sevenDayTrend)
                const pct = Math.round((v / max) * 100)
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex flex-col justify-end" style={{ height: '40px' }}>
                      <div
                        className={`w-full rounded-t transition-all ${
                          isToday
                            ? gap.severity === 'red' ? 'bg-red-400' : 'bg-amber-400'
                            : 'bg-slate-200'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className={`text-xs ${isToday ? 'font-bold text-slate-700' : 'text-slate-400'}`}>
                      {isToday ? 'Today' : ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] || ''}
                    </span>
                    <span className={`text-xs tabular-nums ${isToday ? 'font-semibold text-slate-600' : 'text-slate-400'}`}>
                      {v}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Plain-English explanation */}
          <div className="flex items-start gap-2.5 bg-white/80 border border-white rounded-lg px-4 py-3">
            <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-700">What this usually means:</span>{' '}
              Requests are failing <em>before they reach Leegality</em> — they never hit our servers, so they appear nowhere in your logs as errors. Common causes: expired auth token in your integration, network/firewall issue on your side, or a silent crash in your request queue.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              onClick={() => setNotified(true)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors shadow-sm ${
                notified
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {notified ? 'Tech team notified ✓' : 'Notify my tech team'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function GapDetection({ gaps, onViewWindow }) {
  const activeGaps = gaps.filter(g => g.severity !== 'ok')
  const allHealthy = activeGaps.length === 0

  if (allHealthy) {
    return (
      <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-4">
        <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-800">All endpoints receiving expected call volumes</p>
          <p className="text-xs text-emerald-600 mt-0.5">No missing calls detected across all 4 endpoints in the current window.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
            <h2 className="text-sm font-semibold text-slate-700">Missing Calls — Gap Detection</h2>
          </div>
          <span className="text-xs font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
            {activeGaps.length} endpoint{activeGaps.length !== 1 ? 's' : ''} affected
          </span>
        </div>
        <span className="text-xs text-slate-400">Based on 7-day avg · {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      {/* Context callout */}
      <div className="flex items-start gap-2 text-xs text-slate-500 bg-slate-100 rounded-lg px-3 py-2">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-slate-400" />
        <span>
          Gap detection compares <strong className="text-slate-600">today's received volume</strong> against your 7-day hourly baseline. Missing calls never appear as errors — they simply don't arrive. This is the only way to catch them.
        </span>
      </div>

      {/* Gap rows — show worst first, auto-expand the first one */}
      {activeGaps
        .sort((a, b) => b.dropPct - a.dropPct)
        .map((gap, i) => (
          <GapRow key={gap.endpoint} gap={gap} defaultOpen={i === 0} onViewWindow={onViewWindow} />
        ))
      }

      {/* Healthy endpoints summary */}
      {gaps.filter(g => g.severity === 'ok').length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span className="text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {gaps.filter(g => g.severity === 'ok').map(g => g.endpoint).join(', ')}
            </span>
            {' '}— receiving normal volume
          </span>
        </div>
      )}
    </div>
  )
}

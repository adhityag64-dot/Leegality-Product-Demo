import { Activity, CheckCircle, XCircle, Clock, AlertOctagon, TrendingUp, TrendingDown, Minus } from 'lucide-react'

function Trend({ value, good = 'up' }) {
  if (value === 0) return <span className="flex items-center gap-1 text-slate-400 text-xs"><Minus className="w-3 h-3" /> No change</span>
  const isUp = value > 0
  const isGood = good === 'up' ? isUp : !isUp
  const color = isGood ? 'text-emerald-600' : 'text-red-500'
  const Icon = isUp ? TrendingUp : TrendingDown
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon className="w-3 h-3" />
      {Math.abs(value)}% vs yesterday
    </span>
  )
}

// filterKey maps each card to a filter it applies when clicked
const cards = (stats) => [
  {
    label: 'Total API Calls',
    value: stats.total.toLocaleString(),
    sub: 'Last 24 hours',
    icon: Activity,
    iconBg: 'bg-brand-50',
    iconColor: 'text-brand-600',
    activeIconBg: 'bg-brand-100',
    activeBorder: 'border-brand-400 ring-1 ring-brand-200',
    trend: 8,
    trendGood: 'up',
    filterKey: 'all',
  },
  {
    label: 'Success Rate',
    value: `${stats.successRate}%`,
    sub: `${stats.success} successful`,
    icon: CheckCircle,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    activeIconBg: 'bg-emerald-100',
    activeBorder: 'border-emerald-400 ring-1 ring-emerald-200',
    trend: -2.1,
    trendGood: 'up',
    filterKey: 'success',
  },
  {
    label: 'Failed Calls',
    value: stats.failed.toLocaleString(),
    sub: 'Across all endpoints',
    icon: XCircle,
    iconBg: 'bg-red-50',
    iconColor: 'text-red-500',
    activeIconBg: 'bg-red-100',
    activeBorder: 'border-red-400 ring-1 ring-red-200',
    trend: 34,
    trendGood: 'down',
    highlight: stats.failed > 5,
    filterKey: 'failed',
  },
  {
    label: 'Avg Latency',
    value: `${stats.avgLatency}ms`,
    sub: 'Successful calls only',
    icon: Clock,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    activeIconBg: 'bg-amber-100',
    activeBorder: 'border-amber-400 ring-1 ring-amber-200',
    trend: 12,
    trendGood: 'down',
    filterKey: 'slow',
  },
  {
    label: 'Needs Attention',
    value: stats.needsAttention.toLocaleString(),
    sub: 'Unresolved issues',
    icon: AlertOctagon,
    iconBg: stats.needsAttention > 0 ? 'bg-red-50' : 'bg-slate-50',
    iconColor: stats.needsAttention > 0 ? 'text-red-500' : 'text-slate-400',
    activeIconBg: 'bg-red-100',
    activeBorder: 'border-red-400 ring-1 ring-red-200',
    trend: null,
    highlight: stats.needsAttention > 0,
    filterKey: 'attention',
  },
]

export default function KpiCards({ stats, activeFilter, onFilterChange }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards(stats).map((card) => {
        const Icon = card.icon
        const isActive = activeFilter === card.filterKey

        return (
          <button
            key={card.label}
            onClick={() => onFilterChange(isActive ? null : card.filterKey)}
            className={`text-left bg-white rounded-xl border p-5 shadow-sm hover:shadow-md transition-all cursor-pointer w-full ${
              isActive
                ? card.activeBorder
                : card.highlight
                ? 'border-red-200 ring-1 ring-red-100 hover:border-red-300'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${isActive ? card.activeIconBg : card.iconBg}`}>
                <Icon className={card.iconColor} size={18} />
              </div>
              {card.highlight && !isActive && (
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse mt-1" />
              )}
              {isActive && (
                <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded">Active</span>
              )}
            </div>
            <div className="text-2xl font-bold text-slate-900 leading-none mb-1">
              {card.value}
            </div>
            <div className="text-xs font-medium text-slate-500 mb-2">{card.label}</div>
            {card.trend !== null ? (
              <Trend value={card.trend} good={card.trendGood} />
            ) : (
              <span className="text-xs text-slate-400">{card.sub}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

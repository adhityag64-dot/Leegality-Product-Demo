import { CheckCircle2, AlertTriangle, XCircle, Wifi } from 'lucide-react'

const configs = {
  green: {
    bg: 'bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
    iconColor: 'text-emerald-500',
    dotColor: 'bg-emerald-500',
    title: 'All integrations healthy',
    subtitle: 'All endpoints responding normally. No active incidents.',
    badge: 'bg-emerald-100 text-emerald-700',
    badgeText: 'Operational',
  },
  amber: {
    bg: 'bg-amber-50 border-amber-200',
    icon: AlertTriangle,
    iconColor: 'text-amber-500',
    dotColor: 'bg-amber-500',
    title: 'Degraded — elevated failure rate',
    subtitle: 'Some API calls are failing. Review the alerts below.',
    badge: 'bg-amber-100 text-amber-700',
    badgeText: 'Degraded',
  },
  red: {
    bg: 'bg-red-50 border-red-200',
    icon: XCircle,
    iconColor: 'text-red-500',
    dotColor: 'bg-red-500',
    title: 'Action needed',
    subtitle: null,
    badge: 'bg-red-100 text-red-700',
    badgeText: 'Incident',
  },
}

export default function HealthBanner({ health }) {
  const cfg = configs[health.level]
  const Icon = cfg.icon

  return (
    <div className={`flex items-center justify-between px-5 py-4 rounded-xl border ${cfg.bg} mt-6`}>
      <div className="flex items-center gap-4">
        <div className="relative">
          <Icon className={`w-6 h-6 ${cfg.iconColor}`} />
          {health.level !== 'green' && (
            <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${cfg.dotColor} ring-2 ring-white animate-pulse`} />
          )}
        </div>
        <div>
          <p className="font-semibold text-slate-800 text-sm">
            {cfg.title}
            {health.level === 'red' && health.failedCount > 0 && (
              <span className="font-bold"> — {health.failedCount} failure{health.failedCount !== 1 ? 's' : ''} in the last hour</span>
            )}
          </p>
          <p className="text-slate-500 text-xs mt-0.5">
            {cfg.subtitle || `${health.failedCount} unresolved failure${health.failedCount !== 1 ? 's' : ''} require immediate attention.`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Wifi className="w-3.5 h-3.5" />
          <span>Live</span>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotColor}`} />
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.badge}`}>
          {cfg.badgeText}
        </span>
      </div>
    </div>
  )
}

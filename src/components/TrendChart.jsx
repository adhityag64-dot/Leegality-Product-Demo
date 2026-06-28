import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend
} from 'recharts'
import { TrendingUp, AlertTriangle } from 'lucide-react'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const d = payload[0]?.payload
  if (!d) return null

  const rateColor = d.failureRate > 30 ? '#ef4444' : d.failureRate > 10 ? '#f59e0b' : '#10b981'

  return (
    <div className="bg-slate-900 text-white text-xs rounded-xl px-4 py-3 shadow-2xl border border-slate-700 min-w-[160px]">
      <p className="font-bold text-slate-100 mb-2 text-sm">{d.label}</p>
      <div className="space-y-1.5">
        <div className="flex justify-between gap-6">
          <span className="text-slate-400">Total calls</span>
          <span className="font-semibold">{d.total}</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-emerald-400">Successful</span>
          <span className="font-semibold text-emerald-300">{d.success}</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-red-400">Failed</span>
          <span className="font-semibold text-red-300">{d.failed}</span>
        </div>
        <div className="border-t border-slate-700 pt-1.5 flex justify-between gap-6">
          <span className="text-slate-400">Failure rate</span>
          <span className="font-bold" style={{ color: rateColor }}>{d.failureRate}%</span>
        </div>
      </div>
    </div>
  )
}

function CustomDot(props) {
  const { cx, cy, payload } = props
  if (!payload || payload.failureRate < 10) return null
  const color = payload.failureRate > 30 ? '#ef4444' : '#f59e0b'
  return (
    <circle
      cx={cx} cy={cy} r={5}
      fill={color}
      stroke="#fff"
      strokeWidth={2}
    />
  )
}

export default function TrendChart({ data }) {
  if (!data || data.length === 0) return null

  const maxFailRate = Math.max(...data.map(d => d.failureRate))
  const incidentBucket = data.reduce((best, d) => d.failureRate > (best?.failureRate || 0) ? d : best, null)
  const totalFailed = data.reduce((s, d) => s + d.failed, 0)
  const cleanHours = data.filter(d => d.failed === 0).length

  // Show every 4th label so X axis isn't crowded
  const tickFormatter = (val, idx) => idx % 4 === 0 ? val : ''

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-500" />
            API Call Activity — Last 24 Hours
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Bars = call volume · Line = failure rate %</p>
        </div>
        {incidentBucket && maxFailRate >= 20 && (
          <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
            <div className="text-right">
              <p className="text-xs font-bold text-red-700">Incident at {incidentBucket.label}</p>
              <p className="text-xs text-red-500">{maxFailRate}% failure rate</p>
            </div>
          </div>
        )}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke="#f1f5f9" />

          <XAxis
            dataKey="hour"
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={tickFormatter}
            interval={0}
          />

          {/* Left Y axis: call count */}
          <YAxis
            yAxisId="count"
            orientation="left"
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />

          {/* Right Y axis: failure rate % */}
          <YAxis
            yAxisId="rate"
            orientation="right"
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${v}%`}
            domain={[0, 100]}
            width={36}
          />

          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />

          {/* Reference line at incident peak */}
          {incidentBucket && maxFailRate >= 20 && (
            <ReferenceLine
              yAxisId="rate"
              x={incidentBucket.hour}
              stroke="#ef4444"
              strokeDasharray="4 3"
              strokeWidth={1.5}
              strokeOpacity={0.6}
            />
          )}

          {/* Stacked bars: success (green) + failed (red) */}
          <Bar yAxisId="count" dataKey="success" stackId="calls" fill="#d1fae5" radius={[0, 0, 0, 0]} name="Success" />
          <Bar yAxisId="count" dataKey="failed" stackId="calls" fill="#fca5a5" radius={[3, 3, 0, 0]} name="Failed" />

          {/* Failure rate line */}
          <Line
            yAxisId="rate"
            type="monotone"
            dataKey="failureRate"
            stroke="#ef4444"
            strokeWidth={2}
            dot={<CustomDot />}
            activeDot={{ r: 5, fill: '#ef4444', stroke: '#fff', strokeWidth: 2 }}
            name="Failure rate %"
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-2 justify-center">
        <span className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-3 h-3 rounded-sm bg-emerald-200 inline-block" /> Success calls
        </span>
        <span className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-3 h-3 rounded-sm bg-red-300 inline-block" /> Failed calls
        </span>
        <span className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-5 h-0.5 bg-red-500 inline-block" /> Failure rate %
        </span>
      </div>

      {/* Summary stats */}
      <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'Peak failure rate', value: `${maxFailRate}%`, color: maxFailRate > 30 ? 'text-red-600' : maxFailRate > 10 ? 'text-amber-600' : 'text-emerald-600' },
          { label: 'Total failed (24h)', value: totalFailed, color: totalFailed > 10 ? 'text-red-600' : 'text-slate-700' },
          { label: 'Clean hours', value: `${cleanHours}/24`, color: 'text-emerald-600' },
        ].map(stat => (
          <div key={stat.label}>
            <p className={`text-base font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-slate-400 leading-tight mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

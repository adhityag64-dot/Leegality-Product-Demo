import { Search, SlidersHorizontal } from 'lucide-react'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending' },
]

const ERROR_TYPE_OPTIONS = [
  { value: 'all', label: 'All error types' },
  { value: 'auth', label: 'Auth (401)' },
  { value: 'timeout', label: 'Timeout (504)' },
  { value: 'validation', label: 'Validation (422)' },
  { value: 'rate-limit', label: 'Rate limit (429)' },
  { value: 'server', label: 'Server error (500)' },
]

const TIME_OPTIONS = [
  { value: '1h', label: 'Last 1 hour' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
]

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent hover:border-slate-300 transition-colors cursor-pointer appearance-none pr-8 min-w-[130px]"
      style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  )
}

export default function FilterBar({ filters, onChange, endpoints }) {
  const endpointOptions = [
    { value: 'all', label: 'All endpoints' },
    ...endpoints.map(e => ({ value: e, label: e })),
  ]

  const hasActiveFilters = filters.status !== 'all' || filters.endpoint !== 'all' ||
    filters.errorType !== 'all' || filters.search

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-slate-400">
          <SlidersHorizontal className="w-4 h-4" />
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Filters</span>
        </div>

        <div className="flex items-center flex-1 gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search request ID…"
              value={filters.search}
              onChange={e => onChange({ ...filters, search: e.target.value })}
              className="text-sm pl-9 pr-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent hover:border-slate-300 transition-colors w-44 placeholder:text-slate-400"
            />
          </div>

          <Select
            value={filters.timeRange}
            onChange={v => onChange({ ...filters, timeRange: v })}
            options={TIME_OPTIONS}
          />

          <Select
            value={filters.status}
            onChange={v => onChange({ ...filters, status: v })}
            options={STATUS_OPTIONS}
          />

          <Select
            value={filters.endpoint}
            onChange={v => onChange({ ...filters, endpoint: v })}
            options={endpointOptions}
          />

          <Select
            value={filters.errorType}
            onChange={v => onChange({ ...filters, errorType: v })}
            options={ERROR_TYPE_OPTIONS}
          />

          {hasActiveFilters && (
            <button
              onClick={() => onChange({ status: 'all', endpoint: 'all', timeRange: '24h', errorType: 'all', search: '' })}
              className="text-xs text-brand-600 hover:text-brand-800 font-medium transition-colors underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

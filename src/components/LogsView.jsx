import { useState, useMemo } from 'react'
import { ENDPOINTS } from '../data/mockData'
import FilterBar from './FilterBar'
import CallLogTable from './CallLogTable'

export default function LogsView({ records, onRetry, onResolve }) {
  const [filters, setFilters] = useState({
    status: 'all',
    endpoint: 'all',
    timeRange: '24h',
    errorType: 'all',
    search: '',
  })

  const timeWindows = { '1h': 1, '24h': 24, '7d': 168 }
  const windowHours = timeWindows[filters.timeRange] || 24
  const now = new Date()

  const filtered = useMemo(() => {
    const cutoff = new Date(now.getTime() - windowHours * 60 * 60 * 1000)
    return records.filter(r => {
      if (r.timestamp < cutoff) return false
      if (filters.status !== 'all' && r.status !== filters.status) return false
      if (filters.endpoint !== 'all' && r.endpoint !== filters.endpoint) return false
      if (filters.errorType !== 'all' && r.errorType !== filters.errorType) return false
      if (filters.search && !r.id.toLowerCase().includes(filters.search.toLowerCase())) return false
      return true
    })
  }, [records, filters, windowHours])

  return (
    <div className="space-y-4 mt-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">API Call Logs</h2>
        <p className="text-sm text-slate-500 mt-0.5">Full history of every API request made by your integration.</p>
      </div>
      <FilterBar filters={filters} onChange={setFilters} endpoints={ENDPOINTS} />
      <CallLogTable records={filtered} onRetry={onRetry} onResolve={onResolve} />
    </div>
  )
}

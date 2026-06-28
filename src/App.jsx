import { useState, useMemo, useCallback } from 'react'
import { INITIAL_RECORDS, buildTrendData, ENDPOINTS, GAP_BASELINES, computeGaps } from './data/mockData'
import Header from './components/Header'
import HealthBanner from './components/HealthBanner'
import KpiCards from './components/KpiCards'
import AlertsPanel from './components/AlertsPanel'
import FilterBar from './components/FilterBar'
import CallLogTable from './components/CallLogTable'
import TrendChart from './components/TrendChart'
import AlertSetupModal from './components/AlertSetupModal'
import WebhooksView from './components/WebhooksView'
import GapDetection from './components/GapDetection'
import SettingsView from './components/SettingsView'

function App() {
  const [activeTab, setActiveTab] = useState('Overview')
  const [kpiFilter, setKpiFilter] = useState(null)
  const [records, setRecords] = useState(INITIAL_RECORDS)
  const [dismissedAlerts, setDismissedAlerts] = useState(new Set())
  const [alertModalOpen, setAlertModalOpen] = useState(false)
  const [filters, setFilters] = useState({
    status: 'all',
    endpoint: 'all',
    timeRange: '24h',
    errorType: 'all',
    search: '',
  })

  const trendData = useMemo(() => buildTrendData(), [])
  const gaps = useMemo(() => computeGaps(GAP_BASELINES), [])

  const now = new Date()
  const timeWindows = { '1h': 1, '24h': 24, '7d': 168 }
  const windowHours = timeWindows[filters.timeRange] || 24

  const windowRecords = useMemo(() => {
    const cutoff = new Date(now.getTime() - windowHours * 60 * 60 * 1000)
    return records.filter(r => r.timestamp >= cutoff)
  }, [records, windowHours])

  const filteredRecords = useMemo(() => {
    return windowRecords.filter(r => {
      // KPI card filter
      if (kpiFilter === 'success' && r.status !== 'success') return false
      if (kpiFilter === 'failed' && r.status !== 'failed') return false
      if (kpiFilter === 'slow' && (r.status !== 'success' || r.latency == null || r.latency <= 500)) return false
      if (kpiFilter === 'attention' && !(( r.status === 'failed' || r.status === 'pending') && !r.resolved)) return false
      // Sidebar filters
      if (filters.status !== 'all' && r.status !== filters.status) return false
      if (filters.endpoint !== 'all' && r.endpoint !== filters.endpoint) return false
      if (filters.errorType !== 'all' && r.errorType !== filters.errorType) return false
      if (filters.search && !r.id.toLowerCase().includes(filters.search.toLowerCase())) return false
      return true
    })
  }, [windowRecords, filters, kpiFilter])

  const stats = useMemo(() => {
    const all24h = records.filter(r => {
      const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      return r.timestamp >= cutoff
    })
    const failed = all24h.filter(r => r.status === 'failed')
    const success = all24h.filter(r => r.status === 'success')
    const withLatency = success.filter(r => r.latency != null)
    const avgLatency = withLatency.length > 0
      ? Math.round(withLatency.reduce((s, r) => s + r.latency, 0) / withLatency.length)
      : 0
    const needsAttention = all24h.filter(r => (r.status === 'failed' || r.status === 'pending') && !r.resolved)
    return {
      total: all24h.length,
      failed: failed.length,
      success: success.length,
      successRate: all24h.length > 0 ? ((success.length / all24h.length) * 100).toFixed(1) : '100.0',
      avgLatency,
      needsAttention: needsAttention.length,
    }
  }, [records])

  const health = useMemo(() => {
    const cutoff = new Date(now.getTime() - 60 * 60 * 1000)
    const last1h = records.filter(r => r.timestamp >= cutoff)
    const failedLast1h = last1h.filter(r => r.status === 'failed' && !r.resolved).length
    const failRate = last1h.length > 0 ? failedLast1h / last1h.length : 0
    if (failRate >= 0.15 || failedLast1h >= 5) return { level: 'red', failedCount: failedLast1h }
    if (failRate >= 0.05 || failedLast1h >= 2) return { level: 'amber', failedCount: failedLast1h }
    return { level: 'green', failedCount: failedLast1h }
  }, [records])

  const handleRetry = useCallback((id) => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, retrying: true } : r))
    setTimeout(() => {
      setRecords(prev => prev.map(r => {
        if (r.id !== id) return r
        const success = Math.random() > 0.2
        return { ...r, retrying: false, status: success ? 'success' : 'failed' }
      }))
    }, 1800)
  }, [])

  const handleRetryBatch = useCallback((ids) => {
    setRecords(prev => prev.map(r => ids.includes(r.id) ? { ...r, retrying: true } : r))
    setTimeout(() => {
      setRecords(prev => prev.map(r => {
        if (!ids.includes(r.id)) return r
        const success = Math.random() > 0.15
        return { ...r, retrying: false, status: success ? 'success' : 'failed' }
      }))
    }, 2200)
  }, [])

  const handleResolve = useCallback((id) => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, resolved: true } : r))
  }, [])

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        onAlertSetup={() => setAlertModalOpen(true)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="max-w-screen-2xl mx-auto px-6 pb-12">
        {activeTab === 'Overview' && (
          <div className="space-y-6">
            <HealthBanner health={health} />
            <KpiCards stats={stats} activeFilter={kpiFilter} onFilterChange={setKpiFilter} />
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2 space-y-6">
                <AlertsPanel
                  records={records}
                  dismissed={dismissedAlerts}
                  onDismiss={(id) => setDismissedAlerts(prev => new Set([...prev, id]))}
                  onRetryBatch={handleRetryBatch}
                />
                <FilterBar filters={filters} onChange={setFilters} endpoints={ENDPOINTS} />
                {kpiFilter && (
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-brand-50 border border-brand-200 rounded-xl text-sm text-brand-700 font-medium">
                    <span>Showing:</span>
                    <span className="font-semibold capitalize">
                      {kpiFilter === 'all' ? 'All calls' : kpiFilter === 'attention' ? 'Needs attention' : kpiFilter === 'slow' ? 'Slow calls (>500ms)' : `${kpiFilter} calls`}
                    </span>
                    <button
                      onClick={() => setKpiFilter(null)}
                      className="ml-auto text-xs text-brand-500 hover:text-brand-800 underline underline-offset-2"
                    >
                      Clear
                    </button>
                  </div>
                )}
                <CallLogTable
                  records={filteredRecords}
                  onRetry={handleRetry}
                  onResolve={handleResolve}
                />
              </div>
              <div>
                <TrendChart data={trendData} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Gap Detection' && (
          <div className="mt-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-800">Gap Detection</h2>
              <p className="text-sm text-slate-500 mt-0.5">Detects missing API calls that never reached Leegality — the silent failure no error log can catch.</p>
            </div>
            <GapDetection
              gaps={gaps}
              onViewWindow={(endpoint) => {
                setFilters(prev => ({ ...prev, endpoint, timeRange: '24h', status: 'all' }))
                setActiveTab('Overview')
              }}
            />
          </div>
        )}

        {activeTab === 'Webhooks' && <WebhooksView />}

        {activeTab === 'Settings' && <SettingsView />}
      </main>

      {alertModalOpen && (
        <AlertSetupModal onClose={() => setAlertModalOpen(false)} />
      )}
    </div>
  )
}

export default App

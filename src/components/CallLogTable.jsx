import { useState } from 'react'
import { format } from 'date-fns'
import {
  ChevronDown, ChevronRight, RefreshCw, CheckSquare, Copy,
  AlertCircle, Clock, ShieldX, Zap, Server, HelpCircle
} from 'lucide-react'

const ERROR_ICONS = {
  auth: ShieldX,
  timeout: Clock,
  validation: AlertCircle,
  'rate-limit': Zap,
  server: Server,
}

const ERROR_COLORS = {
  auth: 'text-red-600 bg-red-50',
  timeout: 'text-amber-600 bg-amber-50',
  validation: 'text-purple-600 bg-purple-50',
  'rate-limit': 'text-orange-600 bg-orange-50',
  server: 'text-slate-600 bg-slate-100',
}

function StatusBadge({ status, statusCode }) {
  const styles = {
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    failed: 'bg-red-50 text-red-700 ring-red-200',
    pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  }
  const labels = { success: statusCode || '200', failed: statusCode || 'ERR', pending: 'Pending' }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-md ring-1 ${styles[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'success' ? 'bg-emerald-500' : status === 'failed' ? 'bg-red-500' : 'bg-amber-500'}`} />
      {labels[status]}
    </span>
  )
}

function ErrorTypeBadge({ type }) {
  if (!type) return <span className="text-slate-300 text-xs">—</span>
  const Icon = ERROR_ICONS[type] || HelpCircle
  const color = ERROR_COLORS[type] || 'text-slate-600 bg-slate-100'
  const labels = { auth: 'Auth', timeout: 'Timeout', validation: 'Validation', 'rate-limit': 'Rate limit', server: 'Server' }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded ${color}`}>
      <Icon className="w-3 h-3" />
      {labels[type] || type}
    </span>
  )
}

function LatencyBadge({ latency }) {
  if (latency == null) return <span className="text-slate-400 text-xs italic">—</span>
  const color = latency > 5000 ? 'text-red-600 font-semibold' : latency > 1000 ? 'text-amber-600' : 'text-slate-600'
  const display = latency >= 1000 ? `${(latency / 1000).toFixed(1)}s` : `${latency}ms`
  return <span className={`text-sm tabular-nums ${color}`}>{display}</span>
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}
      title="Copy request ID"
      className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
    >
      {copied ? <span className="text-emerald-600 text-xs font-medium">✓</span> : <Copy className="w-3.5 h-3.5" />}
    </button>
  )
}

function ExpandedRow({ record, onRetry, onResolve }) {
  const [resolved, setResolved] = useState(record.resolved)

  const handleResolve = () => {
    setResolved(true)
    onResolve(record.id)
  }

  const isIdempotencySafe = record.errorType === 'timeout' || record.errorType === 'rate-limit' || record.errorType === 'server'

  return (
    <div className="px-6 pb-5 pt-3 bg-slate-50 border-t border-slate-100">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Error Details</p>
            <div className="bg-white border border-red-100 rounded-lg p-3">
              <p className="text-xs font-mono text-red-700 mb-2">{record.errorDetails?.message || 'No error message'}</p>
              <div className="space-y-1.5">
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Likely cause:</span>{' '}
                  {record.errorDetails?.likelyCause}
                </p>
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Suggested fix:</span>{' '}
                  {record.errorDetails?.suggestedFix}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Transaction Reference</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded">
                {record.transactionRef}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Request Payload (redacted)</p>
            <pre className="text-xs bg-slate-900 text-slate-300 rounded-lg p-3 overflow-auto max-h-36 leading-relaxed font-mono">
              {record.requestPayload}
            </pre>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200">
        {record.status !== 'success' && !resolved && (
          <>
            {isIdempotencySafe ? (
              <button
                onClick={() => onRetry(record.id)}
                disabled={record.retrying}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${record.retrying ? 'animate-spin' : ''}`} />
                {record.retrying ? 'Retrying…' : 'Retry'}
              </button>
            ) : (
              <div className="relative group">
                <button
                  disabled
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-200 text-slate-400 rounded-lg cursor-not-allowed"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
                <div className="absolute bottom-full left-0 mb-1.5 w-56 bg-slate-900 text-white text-xs rounded-lg px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-50">
                  Not safe to retry — no idempotency key on this endpoint. Retrying could create duplicate documents.
                  <div className="absolute top-full left-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900" />
                </div>
              </div>
            )}

            <button
              onClick={handleResolve}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Mark resolved
            </button>
          </>
        )}

        {resolved && (
          <span className="text-xs text-emerald-600 font-medium flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5" />
            Marked as resolved
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-xs text-slate-400 font-mono">{record.id}</span>
          <CopyButton text={record.id} />
        </div>
      </div>
    </div>
  )
}

function TableRow({ record, isExpanded, onToggle, onRetry, onResolve }) {
  const rowBg = record.resolved
    ? 'bg-slate-50 opacity-60'
    : record.retrying
    ? 'bg-brand-50'
    : record.status === 'failed'
    ? 'bg-red-50/40 hover:bg-red-50/70'
    : record.status === 'pending'
    ? 'bg-amber-50/40 hover:bg-amber-50/70'
    : 'hover:bg-slate-50'

  const isActionable = (record.status === 'failed' || record.status === 'pending') && record.errorDetails

  return (
    <>
      <tr
        className={`border-b border-slate-100 transition-colors ${rowBg} ${isActionable ? 'cursor-pointer' : ''}`}
        onClick={isActionable ? onToggle : undefined}
      >
        <td className="pl-5 pr-3 py-3 w-8">
          {isActionable && (
            <div className="text-slate-400">
              {isExpanded
                ? <ChevronDown className="w-4 h-4" />
                : <ChevronRight className="w-4 h-4" />
              }
            </div>
          )}
        </td>
        <td className="px-3 py-3 text-xs text-slate-500 font-mono whitespace-nowrap">
          {format(record.timestamp, 'HH:mm:ss')}
          <div className="text-slate-400 text-xs">{format(record.timestamp, 'MMM d')}</div>
        </td>
        <td className="px-3 py-3">
          <span className="text-xs font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
            {record.endpoint}
          </span>
        </td>
        <td className="px-3 py-3">
          <StatusBadge status={record.status} statusCode={record.statusCode} />
        </td>
        <td className="px-3 py-3">
          <LatencyBadge latency={record.latency} />
        </td>
        <td className="px-3 py-3">
          <ErrorTypeBadge type={record.errorType} />
        </td>
        <td className="px-3 py-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono text-slate-500 truncate max-w-[120px]">{record.id}</span>
            <CopyButton text={record.id} />
          </div>
        </td>
        <td className="px-3 py-3 pr-5">
          {record.retrying ? (
            <span className="flex items-center gap-1 text-xs text-brand-600 font-medium">
              <RefreshCw className="w-3 h-3 animate-spin" /> Retrying…
            </span>
          ) : record.resolved ? (
            <span className="text-xs text-emerald-600 font-medium">Resolved</span>
          ) : isActionable ? (
            <span className="text-xs text-brand-600 font-medium">View details</span>
          ) : null}
        </td>
      </tr>
      {isExpanded && isActionable && (
        <tr>
          <td colSpan={8} className="p-0">
            <ExpandedRow record={record} onRetry={onRetry} onResolve={onResolve} />
          </td>
        </tr>
      )}
    </>
  )
}

export default function CallLogTable({ records, onRetry, onResolve }) {
  const [expandedId, setExpandedId] = useState(null)

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
            <CheckSquare className="w-5 h-5 text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium text-sm">No calls match your filters</p>
          <p className="text-slate-400 text-xs mt-1">Try adjusting the time range or status filter.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">API Call Log</h3>
        <span className="text-xs text-slate-400">{records.length} call{records.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="pl-5 pr-3 py-2.5 w-8" />
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Timestamp</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Endpoint</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Latency</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Error Type</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Request ID</th>
              <th className="px-3 py-2.5 pr-5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map(record => (
              <TableRow
                key={record.id}
                record={record}
                isExpanded={expandedId === record.id}
                onToggle={() => setExpandedId(prev => prev === record.id ? null : record.id)}
                onRetry={onRetry}
                onResolve={onResolve}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

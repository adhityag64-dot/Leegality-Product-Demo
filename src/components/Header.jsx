import { Bell, FileSignature, HelpCircle } from 'lucide-react'

const NAV_ITEMS = ['Overview', 'Gap Detection', 'Webhooks', 'Settings']

export default function Header({ onAlertSetup, activeTab, onTabChange }) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-screen-2xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shadow-sm">
            <FileSignature className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-slate-900 font-semibold text-base tracking-tight">Leegality</span>
            <span className="text-slate-300 text-sm">/</span>
            <span className="text-slate-600 text-sm font-medium">Integration Health</span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(item => (
            <button
              key={item}
              onClick={() => onTabChange(item)}
              className={`px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
                item === activeTab
                  ? 'bg-slate-100 text-slate-800'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onAlertSetup}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">Set up alerts</span>
          </button>
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
            <HelpCircle className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
            <span className="text-brand-700 text-xs font-semibold">AG</span>
          </div>
        </div>
      </div>
    </header>
  )
}

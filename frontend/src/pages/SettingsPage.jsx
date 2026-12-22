import { motion } from 'framer-motion'
import { Database, RefreshCw, ShieldCheck, Wifi, WifiOff } from 'lucide-react'
import { BUTTON_HOVER, BUTTON_TAP, PAGE_TRANSITION } from '../constants/motionPresets'

export default function SettingsPage({
  backendOnline,
  syncingSymbols,
  strictNseValidation,
  onToggleStrictValidation,
  onSyncSymbols,
  onRetryConnection,
}) {
  return (
    <motion.div
      key="settings-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={PAGE_TRANSITION}
      className="space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Settings</h2>
        <p className="text-xs text-slate-400">NSE data feed &amp; backend connection preferences</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="h-4 w-4 text-blue-400" />
              <h3 className="font-display text-base font-bold text-white">Backend &amp; MySQL</h3>
            </div>
            {backendOnline ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <Wifi className="h-3.5 w-3.5" />
                Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                <WifiOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            API proxy target: <code className="text-blue-300">http://localhost:8080/api</code> connected to MySQL schema <code className="text-blue-300">trade_journal</code>.
          </p>
          <button
            type="button"
            onClick={onRetryConnection}
            className="rounded-xl border border-white/10 bg-[#0a1019] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors duration-200 hover:border-blue-400/50 hover:text-white"
          >
            Test Backend Connection
          </button>
        </div>

        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-base font-bold text-white">NSE India Symbol Master</h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Fetches live Equity &amp; F&amp;O master symbol lists from NSE India archives for autocomplete and validation.
          </p>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.06] bg-[#0a1019] px-3.5 py-2.5 text-xs text-slate-200">
            <span>Require strict NSE symbol check on save</span>
            <input
              type="checkbox"
              checked={strictNseValidation}
              onChange={(e) => onToggleStrictValidation(e.target.checked)}
              className="h-4 w-4 accent-blue-500"
            />
          </label>

          <motion.button
            whileHover={BUTTON_HOVER}
            whileTap={BUTTON_TAP}
            type="button"
            disabled={syncingSymbols}
            onClick={onSyncSymbols}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/25 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingSymbols ? 'animate-spin' : ''}`} />
            <span>{syncingSymbols ? 'Syncing NSE...' : 'Sync NSE Symbols Now'}</span>
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}

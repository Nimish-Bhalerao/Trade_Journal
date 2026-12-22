import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Download, FileSpreadsheet, Landmark, TrendingDown, TrendingUp, Zap } from 'lucide-react'
import {
  BUTTON_HOVER,
  BUTTON_TAP,
  CARD_HOVER,
  PAGE_TRANSITION,
} from '../constants/motionPresets'
import { computeCapitalUsed, formatINR, formatPercent, getTradePnl } from '../utils/tradeUtils'

function summarizeBucket(trades) {
  let count = 0
  let closed = 0
  let wins = 0
  let netPnl = 0
  let capital = 0
  let tax = 0

  for (const t of trades) {
    count++
    capital += computeCapitalUsed(t)
    if (t.tax) tax += Number(t.tax)
    const pnl = getTradePnl(t)
    if (pnl !== null) {
      closed++
      netPnl += pnl
      if (pnl > 0) wins++
    }
  }

  return {
    count,
    closed,
    winRate: closed > 0 ? (wins * 100) / closed : 0,
    netPnl,
    capital,
    tax,
  }
}

export default function ReportsPage({ trades }) {
  const equityStats = useMemo(
    () => summarizeBucket(trades.filter((t) => t.segment === 'EQUITY')),
    [trades],
  )
  const fnoStats = useMemo(
    () => summarizeBucket(trades.filter((t) => t.segment === 'FNO')),
    [trades],
  )
  const longStats = useMemo(
    () => summarizeBucket(trades.filter((t) => t.position_side === 'LONG')),
    [trades],
  )
  const shortStats = useMemo(
    () => summarizeBucket(trades.filter((t) => t.position_side === 'SHORT')),
    [trades],
  )

  function handleExportCsv() {
    const headers = [
      'trade_id',
      'symbol',
      'segment',
      'position_side',
      'position_size',
      'trade_date',
      'entry_datetime',
      'entry_price',
      'exit_datetime',
      'exit_price',
      'entry_reason',
      'expectation',
      'exit_reason',
      'tax',
      'status',
      'gross_pnl',
      'net_pnl',
      'return_percent',
    ]
    const escape = (val) => {
      if (val === null || val === undefined) return ''
      const str = String(val)
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
    }
    const lines = [
      headers.join(','),
      ...trades.map((t) => headers.map((h) => escape(t[h])).join(',')),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `trade-journal-nimish-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <motion.div
      key="reports-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={PAGE_TRANSITION}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Performance Reports</h2>
          <p className="text-xs text-slate-400">Segment &amp; directional breakdown with CSV export</p>
        </div>

        <motion.button
          whileHover={BUTTON_HOVER}
          whileTap={BUTTON_TAP}
          type="button"
          disabled={trades.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-[#3b82f6] hover:to-[#2563eb] disabled:opacity-45 sm:text-sm"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </motion.button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          { title: 'Equity Segment', icon: Landmark, color: 'text-indigo-400', data: equityStats },
          { title: 'F&O Derivatives', icon: Zap, color: 'text-sky-400', data: fnoStats },
          { title: 'Long Positions', icon: TrendingUp, color: 'text-emerald-400', data: longStats },
          { title: 'Short Positions', icon: TrendingDown, color: 'text-rose-400', data: shortStats },
        ].map((block) => {
          const Icon = block.icon
          const pos = block.data.netPnl >= 0
          return (
            <motion.div
              key={block.title}
              whileHover={CARD_HOVER}
              className="glass-panel rounded-2xl p-5 hover:border-blue-500/35"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${block.color}`} />
                  <h3 className="font-display text-base font-bold text-white">{block.title}</h3>
                </div>
                <span className="font-mono text-xs text-slate-400">{block.data.count} trades</span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="inner-tile rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Net P&amp;L</div>
                  <div
                    className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                      pos ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatINR(block.data.netPnl, { signed: true })}
                  </div>
                </div>
                <div className="inner-tile rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Win Rate</div>
                  <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                    {formatPercent(block.data.winRate)}
                  </div>
                </div>
                <div className="inner-tile rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Charges</div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-200 tabular-nums">
                    {formatINR(block.data.tax)}
                  </div>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="glass-panel flex items-center gap-3 rounded-2xl p-5 text-xs text-slate-300">
        <FileSpreadsheet className="h-5 w-5 shrink-0 text-blue-400" />
        <span>
          CSV exports include all 14 database columns from <code className="text-blue-300">trade_journal.trades</code> plus computed Gross P&amp;L, Net P&amp;L, and Return %.
        </span>
      </div>
    </motion.div>
  )
}

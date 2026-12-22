import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpenText,
  CheckCircle2,
  Landmark,
  Plus,
  Search,
  SquarePen,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react'
import SegmentedControl from '../components/ui/SegmentedControl'
import { BUTTON_HOVER, BUTTON_TAP, PAGE_TRANSITION, SMOOTH_EASE } from '../constants/motionPresets'
import { formatDate, formatDateTime, formatINR, formatPrice, getTradePnl } from '../utils/tradeUtils'

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'OPEN', label: 'Open', activeClass: 'text-sky-200', pillClass: 'bg-sky-500/20 border border-sky-400/35' },
  { value: 'CLOSED', label: 'Closed', activeClass: 'text-blue-200', pillClass: 'bg-blue-500/25 border border-blue-400/40' },
]

const SEGMENT_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'EQUITY', label: 'Equity', activeClass: 'text-indigo-200', pillClass: 'bg-indigo-500/25 border border-indigo-400/40' },
  { value: 'FNO', label: 'F&O', activeClass: 'text-sky-200', pillClass: 'bg-blue-500/25 border border-blue-400/40' },
]

export default function HistoryPage({
  trades,
  onOpenNewTrade,
  onViewTrade,
  onCloseTrade,
  onEditTrade,
  onDeleteTrade,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase()
    return trades.filter((t) => {
      if (q && !t.symbol.toUpperCase().includes(q) && !t.entry_reason.toUpperCase().includes(q)) {
        return false
      }
      if (statusFilter && t.status !== statusFilter) return false
      if (segmentFilter && t.segment !== segmentFilter) return false
      return true
    })
  }, [trades, query, statusFilter, segmentFilter])

  return (
    <motion.div
      key="history-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={PAGE_TRANSITION}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Trading History</h2>
          <p className="text-xs text-slate-400">Complete execution log and journal notes</p>
        </div>

        <motion.button
          whileHover={BUTTON_HOVER}
          whileTap={BUTTON_TAP}
          type="button"
          onClick={onOpenNewTrade}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-[#3b82f6] hover:to-[#2563eb] sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Log Trade
        </motion.button>
      </div>

      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="relative min-w-[210px] max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol or entry thesis..."
            className="w-full rounded-xl border border-white/10 bg-[#0a1019] py-2 pr-8 pl-9 font-mono text-xs text-white transition-all duration-200 placeholder:font-sans placeholder:text-slate-500 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            layoutId="history-status-pill"
            size="sm"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          <SegmentedControl
            layoutId="history-segment-pill"
            size="sm"
            options={SEGMENT_OPTIONS}
            value={segmentFilter}
            onChange={setSegmentFilter}
          />
        </div>
      </div>

      <div className="glass-panel overflow-hidden rounded-2xl">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No trades match your search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#090e16]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3.5">Symbol</th>
                  <th className="px-3 py-3.5">Entry → Exit</th>
                  <th className="px-3 py-3.5">Journal Thesis</th>
                  <th className="px-3 py-3.5 text-right">Charges</th>
                  <th className="px-3 py-3.5 text-right">Net P&amp;L</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                <AnimatePresence initial={false}>
                  {filtered.map((trade) => {
                    const pnl = getTradePnl(trade)
                    const isClosed = pnl !== null
                    const isProfit = (pnl ?? 0) >= 0
                    const isFno = trade.segment === 'FNO'
                    const isLong = trade.position_side === 'LONG'

                    return (
                      <motion.tr
                        key={trade.trade_id}
                        layout
                        whileHover={{ x: 3, backgroundColor: 'rgba(59, 130, 246, 0.06)' }}
                        transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                        onClick={() => onViewTrade(trade)}
                        className="cursor-pointer transition-colors duration-200"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-white">{trade.symbol}</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                isFno
                                  ? 'bg-sky-500/15 text-sky-300'
                                  : 'bg-indigo-500/15 text-indigo-300'
                              }`}
                            >
                              {isFno ? <Zap className="h-2.5 w-2.5" /> : <Landmark className="h-2.5 w-2.5" />}
                              {trade.segment}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-slate-400">
                            <span
                              className={`inline-flex items-center gap-0.5 font-semibold ${
                                isLong ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {isLong ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              {trade.position_side}
                            </span>
                            <span>· Qty {trade.position_size}</span>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 font-mono text-xs tabular-nums">
                          <div className="text-slate-200">
                            {formatPrice(trade.entry_price)} → {isClosed ? formatPrice(trade.exit_price) : 'Open'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatDate(trade.trade_date)} · {formatDateTime(trade.entry_datetime)}
                          </div>
                        </td>

                        <td className="max-w-[240px] px-3 py-3.5">
                          <p className="truncate text-xs text-slate-200" title={trade.entry_reason}>
                            {trade.entry_reason}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500" title={trade.expectation}>
                            {trade.expectation}
                          </p>
                        </td>

                        <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums">
                          {trade.tax !== null && trade.tax !== undefined ? formatINR(trade.tax) : '—'}
                        </td>

                        <td className="px-3 py-3.5 text-right font-mono text-sm font-bold tabular-nums">
                          {isClosed ? (
                            <span className={isProfit ? 'text-emerald-400' : 'text-rose-400'}>
                              {formatINR(pnl, { signed: true })}
                            </span>
                          ) : (
                            <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              OPEN
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            {!isClosed && (
                              <button
                                type="button"
                                onClick={() => onCloseTrade(trade)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-500/35 bg-blue-500/15 px-2 py-1 text-[11px] font-semibold text-blue-300 transition-colors hover:bg-blue-500/30"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Close
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onViewTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-blue-300"
                              title="View journal"
                            >
                              <BookOpenText className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                              title="Edit trade"
                            >
                              <SquarePen className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                              title="Delete trade"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    )
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  )
}

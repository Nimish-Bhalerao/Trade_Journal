import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, BookOpen, Calendar, Pencil, Receipt, X } from 'lucide-react'
import { SMOOTH_EASE } from '../constants/motionPresets'
import { formatDate, formatDateTime, formatINR, formatPercent, formatPrice } from '../utils/tradeUtils'

export default function TradeDetailModal({ trade, onClose, onEdit, onCloseTrade }) {
  const isClosed = trade?.status === 'CLOSED'
  const netPos = Number(trade?.net_pnl || 0) >= 0
  const capital = trade ? Number(trade.entry_price) * Number(trade.position_size) : 0

  return (
    <AnimatePresence>
      {trade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            className="glass-panel relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">trade_id #{trade.trade_id}</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      trade.segment === 'FNO'
                        ? 'border-sky-500/35 bg-sky-500/15 text-sky-300'
                        : 'border-indigo-500/35 bg-indigo-500/15 text-indigo-300'
                    }`}
                  >
                    {trade.segment}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      trade.position_side === 'LONG'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {trade.position_side} · Qty {trade.position_size}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {formatDate(trade.trade_date)}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold text-white">{trade.symbol}</h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Price Timeline Strip */}
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-white/[0.08] bg-slate-950/70 p-4 sm:grid-cols-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Entry
                </span>
                <div className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                  {formatPrice(trade.entry_price)}
                </div>
                <div className="text-[11px] text-slate-400">{formatDateTime(trade.entry_datetime)}</div>
              </div>

              <div className="flex flex-col justify-center sm:items-center">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  <span className="font-mono">{trade.status}</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Capital: <span className="font-mono text-slate-300">{formatINR(capital)}</span>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                  Exit
                </span>
                <div className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                  {isClosed ? formatPrice(trade.exit_price) : 'In Position'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isClosed ? formatDateTime(trade.exit_datetime) : 'Open trade'}
                </div>
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-3">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">Gross P&amp;L</span>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                  {isClosed ? formatINR(trade.gross_pnl, { signed: true }) : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-3">
                <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <Receipt className="h-3 w-3" /> Statutory Tax
                </span>
                <div className="mt-1 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                  {trade.tax !== null && trade.tax !== undefined ? formatINR(trade.tax) : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-3">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">Net P&amp;L</span>
                <div
                  className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                    !isClosed ? 'text-slate-400' : netPos ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isClosed ? formatINR(trade.net_pnl, { signed: true }) : 'Pending'}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-slate-900/60 p-3">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">Return %</span>
                <div
                  className={`mt-1 font-mono text-sm font-bold tabular-nums ${
                    !isClosed ? 'text-slate-400' : netPos ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isClosed ? formatPercent(trade.return_percent, { signed: true }) : '—'}
                </div>
              </div>
            </div>

            {/* Journal Notes */}
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                Trading Journal Notes
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-slate-950/60 p-3.5">
                <span className="text-[11px] font-semibold text-emerald-300">Entry Reason</span>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{trade.entry_reason}</p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-slate-950/60 p-3.5">
                <span className="text-[11px] font-semibold text-cyan-300">Expectation</span>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{trade.expectation}</p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-slate-950/60 p-3.5">
                <span className="text-[11px] font-semibold text-amber-300">Exit Reason</span>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">
                  {trade.exit_reason || 'No exit reason recorded yet.'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-white/[0.08] pt-4">
              {!isClosed && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onCloseTrade(trade)
                  }}
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  Close Position
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onEdit(trade)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Trade
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

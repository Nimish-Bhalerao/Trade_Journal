import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { AlertCircle, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react'
import { BUTTON_HOVER, BUTTON_TAP, SMOOTH_EASE } from '../constants/motionPresets'
import {
  computeLivePnl,
  formatINR,
  formatPercent,
  formatPrice,
  nowDateTimeInputValue,
  toBackendDateTime,
} from '../utils/tradeUtils'

function CloseTradeForm({ trade, onClose, onConfirmClose }) {
  const [exitDatetime, setExitDatetime] = useState(() => nowDateTimeInputValue())
  const [exitPrice, setExitPrice] = useState('')
  const [exitReason, setExitReason] = useState(trade.exit_reason || '')
  const [tax, setTax] = useState(
    trade.tax !== null && trade.tax !== undefined ? String(trade.tax) : '',
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const preview = computeLivePnl({
    positionSide: trade.position_side,
    positionSize: trade.position_size,
    entryPrice: trade.entry_price,
    exitPrice,
    tax,
  })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!exitDatetime) {
      setError('Exit date & time is required.')
      return
    }
    if (!exitPrice || Number(exitPrice) <= 0) {
      setError('Exit price must be greater than 0.')
      return
    }
    if (tax !== '' && Number(tax) < 0) {
      setError('Tax must not be negative.')
      return
    }

    setSubmitting(true)
    try {
      const closed = await onConfirmClose(trade.trade_id, {
        exit_datetime: toBackendDateTime(exitDatetime),
        exit_price: Number(exitPrice),
        exit_reason: exitReason.trim() || null,
        tax: tax !== '' ? Number(tax) : null,
      })
      if (closed && Number(closed.net_pnl) > 0) {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.65 },
          colors: ['#10b981', '#34d399', '#38bdf8', '#a7f3d0'],
        })
      }
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to close trade')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 12 }}
      transition={{ duration: 0.24, ease: SMOOTH_EASE }}
      className="glass-panel relative z-10 w-full max-w-md overflow-hidden rounded-2xl p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300">
              CLOSE POSITION
            </span>
            <span className="font-mono text-xs text-slate-400">#{trade.trade_id}</span>
          </div>
          <h3 className="mt-2 font-display text-xl font-bold text-white">
            {trade.symbol} · {trade.position_side}
          </h3>
          <p className="mt-0.5 font-mono text-xs text-slate-400">
            Entry {formatPrice(trade.entry_price)} × {trade.position_size} qty
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-950/60 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Exit Date &amp; Time *
            </label>
            <input
              type="datetime-local"
              value={exitDatetime}
              onChange={(e) => setExitDatetime(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 font-mono text-xs text-white focus:border-emerald-400/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Avg Exit Price (₹) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              autoFocus
              value={exitPrice}
              onChange={(e) => setExitPrice(e.target.value)}
              placeholder="Enter exit price"
              className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 font-mono text-xs text-white focus:border-emerald-400/60 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Tax / Statutory Charges (₹)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={tax}
            onChange={(e) => setTax(e.target.value)}
            placeholder="0"
            className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 font-mono text-xs text-white focus:border-emerald-400/60 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Exit Reason</label>
          <textarea
            rows={2}
            value={exitReason}
            onChange={(e) => setExitReason(e.target.value)}
            placeholder="Target achieved, trailing stop hit, or thesis changed..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
          />
        </div>

        {preview && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-xl border p-3.5 ${
              preview.netPnl >= 0
                ? 'border-emerald-500/35 bg-emerald-500/10'
                : 'border-rose-500/35 bg-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Projected Net P&amp;L
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                Gross {formatINR(preview.grossPnl, { signed: true })}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className={`font-display text-xl font-bold tabular-nums ${
                  preview.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatINR(preview.netPnl, { signed: true })}
              </span>
              <span
                className={`font-mono text-xs font-semibold ${
                  preview.netPnl >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {formatPercent(preview.returnPercent, { signed: true })}
              </span>
            </div>
          </motion.div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <motion.button
            whileHover={BUTTON_HOVER}
            whileTap={BUTTON_TAP}
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/25 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirm Exit
          </motion.button>
        </div>
      </form>
    </motion.div>
  )
}

export default function CloseTradeModal({ trade, onClose, onConfirmClose }) {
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
          <CloseTradeForm
            key={trade.trade_id}
            trade={trade}
            onClose={onClose}
            onConfirmClose={onConfirmClose}
          />
        </div>
      )}
    </AnimatePresence>
  )
}

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  CandlestickChart,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  NotebookPen,
  Receipt,
  Sparkles,
  X,
} from 'lucide-react'
import SegmentedControl from './ui/SegmentedControl'
import SymbolAutocomplete from './SymbolAutocomplete'
import {
  BUTTON_HOVER,
  BUTTON_TAP,
  SIDEBAR_TRANSITION,
  SMOOTH_EASE,
} from '../constants/motionPresets'
import {
  POSITION_SIDE_OPTIONS,
  SEGMENT_OPTIONS,
  TRADE_STATUS_OPTIONS,
} from '../constants/tradeOptions'
import {
  computeLivePnl,
  formatINR,
  formatPercent,
  nowDateTimeInputValue,
  toBackendDateTime,
  toDateTimeInputValue,
  todayDateValue,
} from '../utils/tradeUtils'

function buildInitialState(trade) {
  if (trade) {
    return {
      symbol: trade.symbol || '',
      segment: trade.segment || 'EQUITY',
      position_side: trade.position_side || 'LONG',
      position_size: trade.position_size ? String(trade.position_size) : '',
      trade_date: trade.trade_date || todayDateValue(),
      entry_datetime: toDateTimeInputValue(trade.entry_datetime) || nowDateTimeInputValue(),
      entry_price: trade.entry_price !== null && trade.entry_price !== undefined ? String(Number(trade.entry_price)) : '',
      isClosed: Boolean(trade.exit_datetime && trade.exit_price),
      exit_datetime: toDateTimeInputValue(trade.exit_datetime),
      exit_price: trade.exit_price !== null && trade.exit_price !== undefined ? String(Number(trade.exit_price)) : '',
      entry_reason: trade.entry_reason || '',
      expectation: trade.expectation || '',
      exit_reason: trade.exit_reason || '',
      tax: trade.tax !== null && trade.tax !== undefined ? String(trade.tax) : '',
    }
  }
  return {
    symbol: '',
    segment: 'EQUITY',
    position_side: 'LONG',
    position_size: '',
    trade_date: todayDateValue(),
    entry_datetime: nowDateTimeInputValue(),
    entry_price: '',
    isClosed: false,
    exit_datetime: '',
    exit_price: '',
    entry_reason: '',
    expectation: '',
    exit_reason: '',
    tax: '',
  }
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="mt-1 text-[11px] font-medium text-rose-400">{message}</p>
}

function TradeFormPanel({ editingTrade, onClose, onSubmit }) {
  const [form, setForm] = useState(() => buildInitialState(editingTrade))
  const [selectedSymbolMeta, setSelectedSymbolMeta] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const copy = { ...prev }
      delete copy[key]
      return copy
    })
  }

  function handleSymbolPicked(item) {
    setSelectedSymbolMeta(item)
    setForm((prev) => ({
      ...prev,
      symbol: item.symbol,
      segment: item.segment,
      position_size:
        !prev.position_size && item.market_lot && item.market_lot > 1
          ? String(item.market_lot)
          : prev.position_size,
    }))
    setFieldErrors((prev) => {
      const copy = { ...prev }
      delete copy.symbol
      return copy
    })
  }

  function handleToggleClosed(nextClosed) {
    setForm((prev) => ({
      ...prev,
      isClosed: nextClosed,
      exit_datetime: nextClosed ? prev.exit_datetime || nowDateTimeInputValue() : '',
      exit_price: nextClosed ? prev.exit_price : '',
      exit_reason: nextClosed ? prev.exit_reason : '',
    }))
  }

  async function handleFormSubmit(e) {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})

    const localErrors = {}
    if (!form.symbol.trim()) localErrors.symbol = 'Symbol is required'
    if (!form.position_size || Number(form.position_size) <= 0) {
      localErrors.position_size = 'Quantity must be greater than 0'
    }
    if (!form.trade_date) localErrors.trade_date = 'Trade date is required'
    if (!form.entry_datetime) localErrors.entry_datetime = 'Entry date & time is required'
    if (!form.entry_price || Number(form.entry_price) <= 0) {
      localErrors.entry_price = 'Entry price must be greater than 0'
    }
    if (!form.entry_reason.trim()) localErrors.entry_reason = 'Entry logic is required'
    if (!form.expectation.trim()) localErrors.expectation = 'Expectation is required'

    if (form.isClosed) {
      if (!form.exit_datetime) localErrors.exit_datetime = 'Exit date & time is required to close trade'
      if (!form.exit_price || Number(form.exit_price) <= 0) {
        localErrors.exit_price = 'Exit price must be greater than 0'
      }
      if (form.exit_datetime && form.entry_datetime && form.exit_datetime < form.entry_datetime) {
        localErrors.exit_datetime = 'Exit time cannot be earlier than entry'
      }
    }

    if (form.tax !== '' && Number(form.tax) < 0) {
      localErrors.tax = 'Charges must not be negative'
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    const payload = {
      symbol: form.symbol.trim().toUpperCase(),
      segment: form.segment,
      position_side: form.position_side,
      position_size: Number(form.position_size),
      trade_date: form.trade_date,
      entry_datetime: toBackendDateTime(form.entry_datetime),
      entry_price: Number(form.entry_price),
      exit_datetime: form.isClosed ? toBackendDateTime(form.exit_datetime) : null,
      exit_price: form.isClosed ? Number(form.exit_price) : null,
      entry_reason: form.entry_reason.trim(),
      expectation: form.expectation.trim(),
      exit_reason: form.isClosed && form.exit_reason.trim() ? form.exit_reason.trim() : null,
      tax: form.tax !== '' ? Number(form.tax) : null,
    }

    setSubmitting(true)
    try {
      await onSubmit(payload, false, editingTrade?.trade_id)
      if (!editingTrade) {
        setForm(buildInitialState(null))
      }
      onClose()
    } catch (err) {
      setFormError(err.message || 'Failed to save trade')
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const livePreview = form.isClosed
    ? computeLivePnl({
        positionSide: form.position_side,
        positionSize: form.position_size,
        entryPrice: form.entry_price,
        exitPrice: form.exit_price,
        tax: form.tax,
      })
    : null

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={SIDEBAR_TRANSITION}
      className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#080d16] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-blue-400">
            <CandlestickChart className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {editingTrade ? `Edit ${editingTrade.symbol}` : 'Log Trade'}
            </h2>
            <p className="text-xs text-slate-400">Record trade execution and thesis</p>
          </div>
        </div>
        <motion.button
          whileHover={{ rotate: 90, scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          onClick={onClose}
          className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </motion.button>
      </div>

      <form
        onSubmit={handleFormSubmit}
        autoComplete="off"
        className="flex-1 space-y-6 overflow-y-auto px-6 py-5"
      >
        {formError && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/60 p-3.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{formError}</span>
          </motion.div>
        )}

        {/* Trade Setup */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
            <CandlestickChart className="h-3.5 w-3.5" />
            <span>Trade Setup</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">Segment *</span>
              <SegmentedControl
                layoutId="form-segment-pill"
                fullWidth
                ariaLabel="Segment"
                options={SEGMENT_OPTIONS}
                value={form.segment}
                onChange={(val) => updateField('segment', val)}
              />
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">Position Side *</span>
              <SegmentedControl
                layoutId="form-side-pill"
                fullWidth
                ariaLabel="Position Side"
                options={POSITION_SIDE_OPTIONS}
                value={form.position_side}
                onChange={(val) => updateField('position_side', val)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Trading Symbol (NSE) *
            </label>
            <SymbolAutocomplete
              value={form.symbol}
              segment={form.segment}
              onChange={(val) => updateField('symbol', val)}
              onSelectSymbol={handleSymbolPicked}
              error={fieldErrors.symbol}
            />
            {selectedSymbolMeta && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200">
                <span className="truncate">{selectedSymbolMeta.name}</span>
                {selectedSymbolMeta.market_lot > 1 && (
                  <button
                    type="button"
                    onClick={() => updateField('position_size', String(selectedSymbolMeta.market_lot))}
                    className="inline-flex items-center gap-1 rounded bg-emerald-400/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200 hover:bg-emerald-400/30"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    Use Lot ({selectedSymbolMeta.market_lot})
                  </button>
                )}
              </div>
            )}
            <FieldError message={fieldErrors.symbol} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Quantity *</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.position_size}
                onChange={(e) => updateField('position_size', e.target.value)}
                placeholder="e.g. 50"
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
              <FieldError message={fieldErrors.position_size} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Trade Date *</label>
              <input
                type="date"
                value={form.trade_date}
                onChange={(e) => updateField('trade_date', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
              <FieldError message={fieldErrors.trade_date} />
            </div>
          </div>
        </div>

        {/* Entry Details */}
        <div className="space-y-4 border-t border-white/[0.08] pt-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <LogIn className="h-3.5 w-3.5" />
              Entry
            </span>
            <button
              type="button"
              onClick={() => updateField('entry_datetime', nowDateTimeInputValue())}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-400 transition hover:text-emerald-300"
            >
              <Clock className="h-3 w-3" />
              Set Now
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Entry Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                value={form.entry_datetime}
                onChange={(e) => updateField('entry_datetime', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-400/60 focus:outline-none"
              />
              <FieldError message={fieldErrors.entry_datetime} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Avg Entry Price (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.entry_price}
                onChange={(e) => updateField('entry_price', e.target.value)}
                placeholder="e.g. 1250 or 1250.5"
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-400/60 focus:outline-none"
              />
              <FieldError message={fieldErrors.entry_price} />
            </div>
          </div>
        </div>

        {/* Exit Details */}
        <div className="space-y-4 border-t border-white/[0.08] pt-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              <LogOut className="h-3.5 w-3.5" />
              Exit (Optional)
            </span>
            <SegmentedControl
              layoutId="form-status-pill"
              size="sm"
              ariaLabel="Trade status"
              options={TRADE_STATUS_OPTIONS}
              value={form.isClosed ? 'CLOSED' : 'OPEN'}
              onChange={(val) => handleToggleClosed(val === 'CLOSED')}
            />
          </div>

          <AnimatePresence initial={false}>
            {form.isClosed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-4 overflow-hidden"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Exit Date &amp; Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={form.exit_datetime}
                      onChange={(e) => updateField('exit_datetime', e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                    <FieldError message={fieldErrors.exit_datetime} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Avg Exit Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.exit_price}
                      onChange={(e) => updateField('exit_price', e.target.value)}
                      placeholder="e.g. 1295 or 1295.5"
                      className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                    <FieldError message={fieldErrors.exit_price} />
                  </div>
                </div>

                {livePreview && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                      livePreview.netPnl >= 0
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    <span>Projected P&amp;L</span>
                    <div className="flex items-center gap-3 font-mono font-bold">
                      <span>Gross {formatINR(livePreview.grossPnl, { signed: true })}</span>
                      <span>
                        Net {formatINR(livePreview.netPnl, { signed: true })} (
                        {formatPercent(livePreview.returnPercent, { signed: true })})
                      </span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Journal & Charges */}
        <div className="space-y-4 border-t border-white/[0.08] pt-5">
          <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
            <NotebookPen className="h-3.5 w-3.5" />
            Journal Notes &amp; Charges
          </span>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Entry Reason *</label>
            <textarea
              rows={3}
              autoComplete="off"
              value={form.entry_reason}
              onChange={(e) => updateField('entry_reason', e.target.value)}
              className="min-h-[92px] w-full resize-y rounded-xl border border-white/10 bg-slate-950/90 px-4 py-3 text-base leading-relaxed text-white focus:border-indigo-400/60 focus:outline-none"
            />
            <FieldError message={fieldErrors.entry_reason} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Expectation *</label>
            <textarea
              rows={3}
              autoComplete="off"
              value={form.expectation}
              onChange={(e) => updateField('expectation', e.target.value)}
              className="min-h-[92px] w-full resize-y rounded-xl border border-white/10 bg-slate-950/90 px-4 py-3 text-base leading-relaxed text-white focus:border-indigo-400/60 focus:outline-none"
            />
            <FieldError message={fieldErrors.expectation} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Exit Reason</label>
              <input
                type="text"
                value={form.exit_reason}
                onChange={(e) => updateField('exit_reason', e.target.value)}
                placeholder="Why you exited"
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Receipt className="h-3.5 w-3.5 text-amber-400" />
                Statutory Tax (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.tax}
                onChange={(e) => updateField('tax', e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-indigo-400/60 focus:outline-none"
              />
              <FieldError message={fieldErrors.tax} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
          >
            Cancel
          </button>
          <motion.button
            whileHover={BUTTON_HOVER}
            whileTap={BUTTON_TAP}
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-[#3b82f6] hover:to-[#2563eb] disabled:opacity-60 sm:text-sm"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingTrade ? 'Save Changes' : form.isClosed ? 'Log Closed Trade' : 'Log Open Trade'}
          </motion.button>
        </div>
      </form>
    </motion.aside>
  )
}

export default function TradeFormDrawer({ open, editingTrade, onClose, onSubmit }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />
          <TradeFormPanel
            key={editingTrade ? `edit-${editingTrade.trade_id}` : 'new-trade'}
            editingTrade={editingTrade}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        </div>
      )}
    </AnimatePresence>
  )
}

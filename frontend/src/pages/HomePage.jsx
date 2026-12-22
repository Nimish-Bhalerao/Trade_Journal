import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ListChecks,
  Loader2,
  PlusCircle,
  Save,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import SegmentedControl from '../components/ui/SegmentedControl'
import SymbolAutocomplete from '../components/SymbolAutocomplete'
import {
  BUTTON_HOVER,
  BUTTON_TAP,
  CARD_HOVER,
  PAGE_TRANSITION,
  SMOOTH_EASE,
} from '../constants/motionPresets'
import {
  POSITION_SIDE_OPTIONS,
  SEGMENT_OPTIONS,
  TRADE_STATUS_OPTIONS,
} from '../constants/tradeOptions'
import {
  buildCumulativeCurve,
  computeLivePnl,
  computeTodayStats,
  formatDate,
  formatINR,
  formatNumberFlexible,
  formatPercent,
  formatPrice,
  getTradePnl,
  nowDateTimeInputValue,
  toBackendDateTime,
  todayDateValue,
} from '../utils/tradeUtils'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

function formatAxisCompact(val) {
  if (val === 0) return '0'
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}K`
  }
  return `${sign}${Math.round(abs)}`
}

function IntradayTrendChart({ trades, selectedDate }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const dayTrades = useMemo(() => {
    const matching = selectedDate ? trades.filter((t) => t.trade_date === selectedDate) : trades
    return buildCumulativeCurve(matching.length > 0 ? matching : trades)
  }, [trades, selectedDate])

  if (dayTrades.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-[#080d14]/60 text-xs text-slate-500">
        Save and close trades to plot the P&amp;L trend curve.
      </div>
    )
  }

  const width = 560
  const height = 165
  const padLeft = 42
  const padRight = 16
  const padTop = 18
  const padBottom = 26

  const values = [0, ...dayTrades.map((d) => d.cumulativePnl)]
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)
  const span = maxVal - minVal || 1000
  const yMin = minVal - span * 0.1
  const yMax = maxVal + span * 0.1
  const yRange = yMax - yMin || 1

  const coords = dayTrades.map((pt, idx) => {
    const x =
      dayTrades.length === 1
        ? padLeft + (width - padLeft - padRight) / 2
        : padLeft + (idx / (dayTrades.length - 1)) * (width - padLeft - padRight)
    const y =
      padTop + ((yMax - pt.cumulativePnl) / yRange) * (height - padTop - padBottom)
    const timeLabel = pt.date
    return { ...pt, x, y, timeLabel }
  })

  const zeroY = padTop + ((yMax - 0) / yRange) * (height - padTop - padBottom)
  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${Math.min(zeroY, height - padBottom).toFixed(1)} L ${coords[0].x.toFixed(1)} ${Math.min(zeroY, height - padBottom).toFixed(1)} Z`
      : ''

  const latestPnl = dayTrades[dayTrades.length - 1].cumulativePnl
  const strokeColor = latestPnl >= 0 ? '#22c55e' : '#ef4444'
  const yTicks = [yMax, (yMax + yMin) / 2, 0, yMin]
    .filter((v, i, arr) => arr.findIndex((x) => Math.abs(x - v) < span * 0.08) === i)
    .slice(0, 4)

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="relative">
      {activePoint && (
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="text-slate-400">
            {activePoint.symbol} · {formatDate(activePoint.date)}
          </span>
          <span
            className={`font-mono font-semibold ${
              activePoint.cumulativePnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatINR(activePoint.cumulativePnl, { signed: true })}
          </span>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full overflow-visible">
        <defs>
          <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => {
          const yPos = padTop + ((yMax - tick) / yRange) * (height - padTop - padBottom)
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={yPos}
                y2={yPos}
                stroke={Math.abs(tick) < 0.01 ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.08)'}
                strokeDasharray={Math.abs(tick) < 0.01 ? '3 3' : undefined}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={yPos + 3.5}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {formatAxisCompact(tick)}
              </text>
            </g>
          )
        })}

        {areaPath && (
          <motion.path
            d={areaPath}
            fill="url(#trendAreaFill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, ease: SMOOTH_EASE }}
          />
        )}

        {coords.length > 1 && (
          <motion.path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.95, ease: SMOOTH_EASE }}
          />
        )}

        {coords.map((pt, idx) => (
          <g key={pt.tradeId}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 5.5 : 3.2}
              fill={pt.tradePnl >= 0 ? '#22c55e' : '#ef4444'}
              stroke="#0c121b"
              strokeWidth="2"
              className="transition-all duration-200"
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r="14"
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          </g>
        ))}

        {coords.map((pt, idx) => {
          const showLabel =
            coords.length <= 6 || idx === 0 || idx === coords.length - 1 || idx % 2 === 0
          if (!showLabel) return null
          return (
            <text
              key={`lbl-${pt.tradeId}`}
              x={pt.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[9.5px]"
            >
              #{idx + 1} {pt.symbol.slice(0, 6)}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

export default function HomePage({
  trades,
  loading,
  selectedDate,
  onChangeDate,
  onSaveQuickTrade,
  onNavigateAnalyze,
  onNavigateHistory,
  onViewTrade,
  onCloseTrade,
}) {
  const [symbol, setSymbol] = useState('')
  const [segment, setSegment] = useState('FNO')
  const [positionSide, setPositionSide] = useState('SHORT')
  const [positionSize, setPositionSize] = useState('65')
  const [entryPrice, setEntryPrice] = useState('')
  const [exitPrice, setExitPrice] = useState('')
  const [entryReason, setEntryReason] = useState('')
  const [expectation, setExpectation] = useState('')
  const [tax, setTax] = useState('')
  const [tradeStatus, setTradeStatus] = useState('CLOSED')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const activeDate = selectedDate || todayDateValue()
  const stats = useMemo(() => computeTodayStats(trades, selectedDate), [trades, selectedDate])

  // Show trades for selectedDate, or latest trades if none logged on that date yet
  const todaysList = useMemo(() => {
    if (!selectedDate) return trades.slice(0, 6)
    const filtered = trades.filter((t) => t.trade_date === selectedDate)
    return (filtered.length > 0 ? filtered : trades).slice(0, 6)
  }, [trades, selectedDate])

  const showingFallbackLatest =
    Boolean(selectedDate) &&
    trades.length > 0 &&
    !trades.some((t) => t.trade_date === selectedDate)

  const todayPositive = stats.todayNetPnl >= 0
  const winRingCircumference = 2 * Math.PI * 17
  const winRingOffset =
    winRingCircumference - (Math.min(Math.max(stats.winRate, 0), 100) / 100) * winRingCircumference

  const projectedPnl =
    tradeStatus === 'CLOSED'
      ? computeLivePnl({
          positionSide,
          positionSize,
          entryPrice,
          exitPrice,
          tax,
        })
      : null

  function handleSymbolSelect(item) {
    setSymbol(item.symbol)
    setSegment(item.segment)
    if (item.market_lot && item.market_lot > 1) {
      setPositionSize(String(item.market_lot))
    }
  }

  async function handleQuickSave(e) {
    e.preventDefault()
    setFormError('')

    if (!symbol.trim()) {
      setFormError('Enter a trading symbol.')
      return
    }
    if (!positionSize || Number(positionSize) <= 0) {
      setFormError('Quantity must be greater than 0.')
      return
    }
    if (!entryPrice || Number(entryPrice) <= 0) {
      setFormError('Entry price must be greater than 0.')
      return
    }
    if (tradeStatus === 'CLOSED' && (!exitPrice || Number(exitPrice) <= 0)) {
      setFormError('Exit price is required when Trade Status is Closed.')
      return
    }
    if (!entryReason.trim() || !expectation.trim()) {
      setFormError('Strategy / Entry Reason and Expectation are required.')
      return
    }

    const nowDt = toBackendDateTime(nowDateTimeInputValue())
    const entryDt = selectedDate ? `${selectedDate}T${nowDt.slice(11)}` : nowDt

    const payload = {
      symbol: symbol.trim().toUpperCase(),
      segment,
      position_side: positionSide,
      position_size: Number(positionSize),
      trade_date: activeDate,
      entry_datetime: entryDt,
      entry_price: Number(entryPrice),
      exit_datetime: tradeStatus === 'CLOSED' ? entryDt : null,
      exit_price: tradeStatus === 'CLOSED' ? Number(exitPrice) : null,
      entry_reason: entryReason.trim(),
      expectation: expectation.trim(),
      exit_reason: tradeStatus === 'CLOSED' ? 'Quick entry closed trade' : null,
      tax: tax !== '' ? Number(tax) : null,
    }

    setSaving(true)
    try {
      await onSaveQuickTrade(payload, false)
      setSymbol('')
      setEntryPrice('')
      setExitPrice('')
      setEntryReason('')
      setExpectation('')
      setTax('')
    } catch (err) {
      setFormError(err.message || 'Could not save trade.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      key="dashboard-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={PAGE_TRANSITION}
      className="space-y-5"
    >
      {/* Top Greeting + Date Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-[26px]">
            {getGreeting()}, Nimish 👋
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
            Track trades, analyze performance and improve your edge.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d1421] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors duration-200 hover:border-blue-400/45">
            <Calendar className="h-3.5 w-3.5 text-blue-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className="bg-transparent font-mono text-xs text-slate-100 focus:outline-none"
            />
          </label>
          {selectedDate && (
            <button
              type="button"
              onClick={() => onChangeDate('')}
              className="rounded-xl border border-white/10 bg-[#0d1421] px-3 py-2 text-xs font-medium text-slate-300 transition-colors duration-200 hover:border-blue-400/45 hover:text-white"
            >
              All Dates
            </button>
          )}
          <div
            title="Nimish Bhalerao"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121a28] font-display text-xs font-bold text-slate-200 sm:flex"
          >
            NB
          </div>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Today's P&L */}
        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel group flex items-center gap-4 rounded-2xl p-4.5 hover:border-blue-500/35"
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out group-hover:scale-110 ${
              todayPositive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}
          >
            {todayPositive ? (
              <TrendingUp className="h-5 w-5" />
            ) : (
              <TrendingDown className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-400">
              {selectedDate ? "Today's P&L" : 'Total Net P&L'}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <AnimatedNumber
                value={stats.todayNetPnl}
                format={(v) => formatINR(v, { signed: true })}
                className={`font-display text-xl font-bold sm:text-2xl ${
                  loading ? 'text-slate-400' : todayPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              />
              <span
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                  stats.returnPercent >= 0
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                {formatPercent(stats.returnPercent, { signed: true })}
              </span>
            </div>
          </div>
        </motion.div>

        {/* 2. Trades */}
        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel group flex items-center gap-4 rounded-2xl p-4.5 hover:border-blue-500/35"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 transition-transform duration-300 ease-out group-hover:scale-110">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-400">Trades</div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <AnimatedNumber
                value={stats.todayCount}
                format={(v) => String(Math.round(v))}
                className="font-display text-xl font-bold text-white sm:text-2xl"
              />
              <span className="font-mono text-xs text-slate-400">
                {stats.wins}W · {stats.losses}L
              </span>
            </div>
          </div>
        </motion.div>

        {/* 3. Win Rate */}
        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel group flex items-center gap-3.5 rounded-2xl p-4.5 hover:border-blue-500/35"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 transition-transform duration-300 ease-out group-hover:scale-110">
            <Target className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-400">Win Rate</div>
            <div className="mt-1">
              <AnimatedNumber
                value={stats.winRate}
                format={(v) => `${Math.round(v)}%`}
                className="font-display text-xl font-bold text-white sm:text-2xl"
              />
            </div>
          </div>
          <svg className="h-11 w-11 shrink-0 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
            <circle
              cx="22"
              cy="22"
              r="17"
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="4"
            />
            <motion.circle
              cx="22"
              cy="22"
              r="17"
              fill="none"
              stroke="#22c55e"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={winRingCircumference}
              initial={{ strokeDashoffset: winRingCircumference }}
              animate={{ strokeDashoffset: winRingOffset }}
              transition={{ duration: 0.9, ease: SMOOTH_EASE }}
            />
          </svg>
        </motion.div>

        {/* 4. RR (Avg) */}
        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel group flex items-center gap-4 rounded-2xl p-4.5 hover:border-blue-500/35"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 transition-transform duration-300 ease-out group-hover:scale-110">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-400">RR (Avg)</div>
            <div className="mt-1 font-display text-xl font-bold text-white sm:text-2xl tabular-nums">
              {stats.rrRatio !== null ? `1 : ${stats.rrRatio}` : '—'}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Middle Row: Bigger Log a Trade (7 cols) + Today's Trades (5 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Spacious Inline Log a Trade Quick Entry Card */}
        <motion.form
          onSubmit={handleQuickSave}
          autoComplete="off"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...PAGE_TRANSITION, delay: 0.04 }}
          className="glass-panel flex flex-col justify-between rounded-2xl p-6 sm:p-7 xl:col-span-7"
        >
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PlusCircle className="h-5 w-5 text-blue-400" />
                <h3 className="font-display text-lg font-bold text-white">Log a Trade</h3>
              </div>
              <span className="rounded-lg border border-blue-500/30 bg-blue-500/12 px-3 py-1 text-xs font-semibold text-blue-300">
                Quick Entry
              </span>
            </div>

            {formError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">Segment</span>
                <SegmentedControl
                  layoutId="quick-segment-pill"
                  size="lg"
                  fullWidth
                  ariaLabel="Segment"
                  options={SEGMENT_OPTIONS}
                  value={segment}
                  onChange={setSegment}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Symbol</label>
                <SymbolAutocomplete
                  value={symbol}
                  segment={segment}
                  onChange={setSymbol}
                  onSelectSymbol={handleSymbolSelect}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">Position</span>
                <SegmentedControl
                  layoutId="quick-position-pill"
                  size="lg"
                  fullWidth
                  ariaLabel="Position"
                  options={POSITION_SIDE_OPTIONS}
                  value={positionSide}
                  onChange={setPositionSide}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Quantity</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={positionSize}
                  onChange={(e) => setPositionSize(e.target.value)}
                  placeholder="65"
                  className="w-full rounded-xl border border-white/10 bg-[#0a1019] px-3.5 py-3 font-mono text-sm text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Entry Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  placeholder="120"
                  className="w-full rounded-xl border border-white/10 bg-[#0a1019] px-3.5 py-3 font-mono text-sm text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Exit Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  disabled={tradeStatus === 'OPEN'}
                  value={tradeStatus === 'OPEN' ? '' : exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  placeholder={tradeStatus === 'OPEN' ? 'Open' : '85'}
                  className="w-full rounded-xl border border-white/10 bg-[#0a1019] px-3.5 py-3 font-mono text-sm text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:opacity-45"
                />
              </div>

              <div className="sm:col-span-3 grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Tax (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={tax}
                    onChange={(e) => setTax(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-white/10 bg-[#0a1019] px-3.5 py-3 font-mono text-sm text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">Status</span>
                  <SegmentedControl
                    layoutId="quick-status-pill"
                    size="lg"
                    fullWidth
                    ariaLabel="Status"
                    options={TRADE_STATUS_OPTIONS}
                    value={tradeStatus}
                    onChange={setTradeStatus}
                  />
                </div>
              </div>

              <div className="sm:col-span-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="quick-entry-reason"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Strategy / Entry Reason
                  </label>
                  <textarea
                    id="quick-entry-reason"
                    rows={3}
                    autoComplete="off"
                    value={entryReason}
                    onChange={(e) => setEntryReason(e.target.value)}
                    className="min-h-[96px] w-full resize-y rounded-xl border border-white/10 bg-[#0a1019] px-4 py-3 text-base leading-relaxed text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quick-expectation"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Expectation
                  </label>
                  <textarea
                    id="quick-expectation"
                    rows={3}
                    autoComplete="off"
                    value={expectation}
                    onChange={(e) => setExpectation(e.target.value)}
                    className="min-h-[96px] w-full resize-y rounded-xl border border-white/10 bg-[#0a1019] px-4 py-3 text-base leading-relaxed text-white transition-all duration-200 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {projectedPnl && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
                  projectedPnl.netPnl >= 0
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                }`}
              >
                <span className="font-medium">Estimated Net P&amp;L</span>
                <div className="flex items-center gap-3 font-mono font-bold">
                  <span>{formatINR(projectedPnl.netPnl, { signed: true })}</span>
                  <span>({formatPercent(projectedPnl.returnPercent, { signed: true })})</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Save Trade + Analyze Trades Buttons */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <motion.button
              whileHover={BUTTON_HOVER}
              whileTap={BUTTON_TAP}
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-[#3b82f6] hover:to-[#2563eb] hover:shadow-blue-500/40 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save Trade</span>
            </motion.button>

            <motion.button
              whileHover={BUTTON_HOVER}
              whileTap={BUTTON_TAP}
              type="button"
              onClick={onNavigateAnalyze}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101826] px-5 py-3.5 text-sm font-bold text-slate-100 shadow-lg shadow-black/25 transition-all duration-200 hover:border-blue-400/50 hover:bg-[#152033]"
            >
              <BarChart3 className="h-4 w-4 text-blue-400" />
              <span>Analyze Trades</span>
            </motion.button>
          </div>
        </motion.form>

        {/* Right: Today's Trades List Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...PAGE_TRANSITION, delay: 0.08 }}
          className="glass-panel flex flex-col rounded-2xl p-5 xl:col-span-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-blue-400" />
              <h3 className="font-display text-base font-bold text-white">
                {showingFallbackLatest || !selectedDate ? 'Recent Trades' : "Today's Trades"}
              </h3>
            </div>
            <button
              type="button"
              onClick={onNavigateHistory}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 transition-colors duration-200 hover:text-blue-300"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {todaysList.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/[0.08] py-12 text-xs text-slate-500">
              No trades logged yet. Use Quick Entry on the left to add one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-medium text-slate-400">
                    <th className="py-2.5 pr-2">Symbol</th>
                    <th className="px-2 py-2.5">Type</th>
                    <th className="px-2 py-2.5 text-right">Qty</th>
                    <th className="px-2 py-2.5 text-right">Entry</th>
                    <th className="px-2 py-2.5 text-right">Exit</th>
                    <th className="py-2.5 pl-2 text-right">P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  <AnimatePresence initial={false}>
                    {todaysList.map((trade) => {
                      const pnl = getTradePnl(trade)
                      const isClosed = pnl !== null
                      const isProfit = (pnl ?? 0) >= 0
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
                          <td className="py-3 pr-2 font-display font-semibold text-white">
                            {trade.symbol}
                          </td>
                          <td className="px-2 py-3">
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                isLong
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {trade.position_side}
                            </span>
                          </td>
                          <td className="px-2 py-3 text-right font-mono text-slate-300 tabular-nums">
                            {trade.position_size}
                          </td>
                          <td className="px-2 py-3 text-right font-mono text-slate-300 tabular-nums">
                            {formatNumberFlexible(trade.entry_price)}
                          </td>
                          <td className="px-2 py-3 text-right font-mono text-slate-300 tabular-nums">
                            {isClosed ? formatNumberFlexible(trade.exit_price) : '—'}
                          </td>
                          <td
                            className="py-3 pl-2 text-right font-mono font-bold tabular-nums"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isClosed ? (
                              <span className={isProfit ? 'text-emerald-400' : 'text-rose-400'}>
                                {formatINR(pnl, { signed: true })}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onCloseTrade(trade)}
                                className="inline-flex items-center gap-1 rounded-md border border-blue-500/35 bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-300 transition-colors duration-200 hover:bg-blue-500/25"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Close
                              </button>
                            )}
                          </td>
                        </motion.tr>
                      )
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Row: P&L Trend (Left) + Performance Summary (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...PAGE_TRANSITION, delay: 0.12 }}
          className="glass-panel rounded-2xl p-5 xl:col-span-7"
        >
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-400" />
            <h3 className="font-display text-sm font-bold text-white">
              {selectedDate ? 'P&L Trend (Selected Day)' : 'P&L Trend (Overall)'}
            </h3>
          </div>
          <IntradayTrendChart trades={trades} selectedDate={selectedDate} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...PAGE_TRANSITION, delay: 0.16 }}
          className="glass-panel rounded-2xl p-5 xl:col-span-5"
        >
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-blue-400" />
            <h3 className="font-display text-sm font-bold text-white">Performance Summary</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="inner-tile rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Gross P&amp;L</div>
              <div
                className={`mt-1.5 font-display text-lg font-bold tabular-nums ${
                  stats.grossPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatINR(stats.grossPnl, { signed: true })}
              </div>
            </div>

            <div className="inner-tile rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Total Charges</div>
              <div className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                {formatPrice(stats.totalTax)}
              </div>
            </div>

            <div className="inner-tile rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Net P&amp;L</div>
              <div
                className={`mt-1.5 font-display text-lg font-bold tabular-nums ${
                  stats.todayNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatINR(stats.todayNetPnl, { signed: true })}
              </div>
            </div>

            <div className="inner-tile rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Return %</div>
              <div
                className={`mt-1.5 font-display text-lg font-bold tabular-nums ${
                  stats.returnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatPercent(stats.returnPercent, { signed: true })}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownUp,
  ArrowLeft,
  BadgeIndianRupee,
  BookOpenText,
  CheckCircle2,
  Landmark,
  Percent,
  RefreshCw,
  Search,
  SquarePen,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import SegmentedControl from '../components/ui/SegmentedControl'
import {
  BUTTON_HOVER,
  BUTTON_TAP,
  CARD_HOVER,
  PAGE_TRANSITION,
  SMOOTH_EASE,
} from '../constants/motionPresets'
import {
  buildCumulativeCurve,
  computeCapitalUsed,
  formatDateTime,
  formatINR,
  formatPercent,
  formatPrice,
  getTradeOutcome,
  getTradePnl,
  getTradePnlPercent,
  sortTrades,
} from '../utils/tradeUtils'

const SORT_OPTIONS = [
  { value: 'profit', label: 'Profit', icon: <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> },
  { value: 'loss', label: 'Loss', icon: <TrendingDown className="h-3.5 w-3.5 text-rose-400" /> },
  { value: 'pnl_percent', label: 'P&L %', icon: <Percent className="h-3.5 w-3.5 text-blue-400" /> },
  { value: 'capital_used', label: 'Capital Used', icon: <Wallet className="h-3.5 w-3.5 text-sky-400" /> },
  { value: 'trade_date', label: 'Date' },
]

const OUTCOME_OPTIONS = [
  { value: '', label: 'All' },
  {
    value: 'PROFIT',
    label: 'Profit',
    activeClass: 'text-emerald-200',
    pillClass: 'bg-emerald-500/20 border border-emerald-400/35',
  },
  {
    value: 'LOSS',
    label: 'Loss',
    activeClass: 'text-rose-200',
    pillClass: 'bg-rose-500/20 border border-rose-400/35',
  },
  {
    value: 'OPEN',
    label: 'Open',
    activeClass: 'text-sky-200',
    pillClass: 'bg-sky-500/20 border border-sky-400/35',
  },
]

const SEGMENT_OPTIONS = [
  { value: '', label: 'All' },
  {
    value: 'EQUITY',
    label: 'Equity',
    activeClass: 'text-indigo-200',
    pillClass: 'bg-indigo-500/25 border border-indigo-400/40',
  },
  {
    value: 'FNO',
    label: 'F&O',
    activeClass: 'text-sky-200',
    pillClass: 'bg-blue-500/25 border border-blue-400/40',
  },
]

function EquityCurveSparkline({ trades }) {
  const points = buildCumulativeCurve(trades)
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (points.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#090e16]/60 text-xs text-slate-500">
        Close at least one trade to plot your cumulative P&amp;L curve.
      </div>
    )
  }

  const width = 560
  const height = 128
  const padX = 16
  const padY = 16

  const values = [0, ...points.map((p) => p.cumulativePnl)]
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)
  const range = maxVal - minVal || 1

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2)
    const y = height - padY - ((pt.cumulativePnl - minVal) / range) * (height - padY * 2)
    return { ...pt, x, y }
  })

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - 6} L ${coords[0].x.toFixed(1)} ${height - 6} Z`
      : ''

  const latestCumulative = points[points.length - 1].cumulativePnl
  const strokeColor = latestCumulative >= 0 ? '#22c55e' : '#ef4444'
  const zeroY = height - padY - ((0 - minVal) / range) * (height - padY * 2)
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1]

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-slate-400">
          {activePoint.symbol} · {activePoint.date}
        </span>
        <span
          className={`font-mono font-semibold tabular-nums ${
            activePoint.cumulativePnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatINR(activePoint.cumulativePnl, { signed: true })}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full overflow-visible">
        <defs>
          <linearGradient id="analyzeCurveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {minVal < 0 && maxVal > 0 && (
          <line
            x1={padX}
            x2={width - padX}
            y1={zeroY}
            y2={zeroY}
            stroke="rgba(148,163,184,0.22)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        )}

        {areaPath && (
          <motion.path
            d={areaPath}
            fill="url(#analyzeCurveGrad)"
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
            transition={{ duration: 0.9, ease: SMOOTH_EASE }}
          />
        )}

        {coords.map((pt, idx) => (
          <g key={pt.tradeId}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 6 : 3.5}
              fill={pt.tradePnl >= 0 ? '#22c55e' : '#ef4444'}
              stroke="#070a10"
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
      </svg>
    </div>
  )
}

export default function AnalyzePage({
  trades,
  syncingSymbols,
  onSyncSymbols,
  onBackHome,
  onViewTrade,
  onCloseTrade,
  onEditTrade,
  onDeleteTrade,
}) {
  const [symbolQuery, setSymbolQuery] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState('')
  const [sortBy, setSortBy] = useState('pnl_percent')
  const [sortDir, setSortDir] = useState('desc')

  const filteredAndSorted = useMemo(() => {
    const q = symbolQuery.trim().toUpperCase()
    const filtered = trades.filter((t) => {
      if (q && !t.symbol.toUpperCase().includes(q)) return false
      if (segmentFilter && t.segment !== segmentFilter) return false
      if (outcomeFilter && getTradeOutcome(t) !== outcomeFilter) return false
      return true
    })
    return sortTrades(filtered, sortBy, sortDir)
  }, [trades, symbolQuery, segmentFilter, outcomeFilter, sortBy, sortDir])

  const stats = useMemo(() => {
    let totalNetPnl = 0
    let totalCapital = 0
    let closedCapital = 0
    let profitCount = 0
    let lossCount = 0
    let closedCount = 0

    for (const t of filteredAndSorted) {
      const cap = computeCapitalUsed(t)
      totalCapital += cap
      const pnl = getTradePnl(t)
      if (pnl !== null) {
        closedCount++
        closedCapital += cap
        totalNetPnl += pnl
        if (pnl > 0) profitCount++
        else if (pnl < 0) lossCount++
      }
    }

    const winRate = closedCount > 0 ? (profitCount * 100) / closedCount : 0
    const overallReturnPct = closedCapital > 0 ? (totalNetPnl * 100) / closedCapital : 0

    return {
      totalNetPnl: Number(totalNetPnl.toFixed(2)),
      totalCapital: Number(totalCapital.toFixed(2)),
      profitCount,
      lossCount,
      closedCount,
      winRate: Number(winRate.toFixed(2)),
      overallReturnPct: Number(overallReturnPct.toFixed(2)),
    }
  }, [filteredAndSorted])

  function handleSortChange(nextSort) {
    if (nextSort === sortBy) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(nextSort)
      setSortDir('desc')
    }
  }

  return (
    <motion.div
      key="analyze-page"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={PAGE_TRANSITION}
      className="space-y-5"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ x: -2, scale: 1.02 }}
            whileTap={BUTTON_TAP}
            transition={{ duration: 0.18, ease: SMOOTH_EASE }}
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0d1421] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors duration-200 hover:border-blue-400/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-blue-400" />
            Back to Dashboard
          </motion.button>
          <div>
            <h2 className="font-display text-xl font-bold text-white">Trade Performance Analyzer</h2>
            <p className="text-xs text-slate-400">
              P&amp;L, % P&amp;L, capital deployed &amp; profit/loss ranking
            </p>
          </div>
        </div>

        <motion.button
          whileHover={BUTTON_HOVER}
          whileTap={BUTTON_TAP}
          type="button"
          disabled={syncingSymbols}
          onClick={onSyncSymbols}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d1421] px-3 py-2 text-xs font-medium text-slate-200 transition-colors duration-200 hover:border-blue-400/50 hover:text-white disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-blue-400 ${syncingSymbols ? 'animate-spin' : ''}`} />
          <span>{syncingSymbols ? 'Syncing NSE...' : 'Sync NSE Symbols'}</span>
        </motion.button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel rounded-2xl p-5 hover:border-blue-500/35"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Filtered Net P&amp;L</span>
            <BadgeIndianRupee className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <AnimatedNumber
              value={stats.totalNetPnl}
              format={(v) => formatINR(v, { signed: true })}
              className={`font-display text-2xl font-bold ${
                stats.totalNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            ROI on closed capital:{' '}
            <strong className="font-mono text-white">
              {formatPercent(stats.overallReturnPct, { signed: true })}
            </strong>
          </p>
        </motion.div>

        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel rounded-2xl p-5 hover:border-blue-500/35"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Capital Used</span>
            <Wallet className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <AnimatedNumber
              value={stats.totalCapital}
              format={(v) => formatINR(v)}
              className="font-display text-2xl font-bold text-white"
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Across <strong className="font-mono text-white">{filteredAndSorted.length}</strong> trades
          </p>
        </motion.div>

        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel rounded-2xl p-5 hover:border-blue-500/35"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Win Rate</span>
            <Target className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <AnimatedNumber
              value={stats.winRate}
              format={(v) => formatPercent(v)}
              className="font-display text-2xl font-bold text-emerald-400"
            />
          </div>
          <div className="mt-2 flex gap-2 text-[11px]">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-emerald-300">
              {stats.profitCount} Profit
            </span>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-rose-300">
              {stats.lossCount} Loss
            </span>
          </div>
        </motion.div>

        <motion.div
          whileHover={CARD_HOVER}
          className="glass-panel rounded-2xl p-4 hover:border-blue-500/35"
        >
          <div className="mb-1 text-xs font-medium text-slate-400">Cumulative P&amp;L Curve</div>
          <EquityCurveSparkline trades={filteredAndSorted} />
        </motion.div>
      </div>

      {/* Sort & Filter Controls */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sort by</span>
            <SegmentedControl
              layoutId="analyze-sort-pill"
              size="sm"
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={handleSortChange}
            />
            <motion.button
              whileHover={BUTTON_HOVER}
              whileTap={BUTTON_TAP}
              type="button"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#0a1019] px-3 py-1.5 font-mono text-xs text-blue-300 transition-colors duration-200 hover:border-blue-400/50"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              {sortDir === 'desc' ? 'High → Low' : 'Low → High'}
            </motion.button>
          </div>

          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={symbolQuery}
              onChange={(e) => setSymbolQuery(e.target.value)}
              placeholder="Filter symbol..."
              className="w-full rounded-xl border border-white/10 bg-[#0a1019] py-1.5 pr-8 pl-8 font-mono text-xs text-white transition-all duration-200 placeholder:font-sans placeholder:text-slate-500 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
            />
            {symbolQuery && (
              <button
                type="button"
                onClick={() => setSymbolQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-3">
          <SegmentedControl
            layoutId="analyze-outcome-pill"
            size="sm"
            options={OUTCOME_OPTIONS}
            value={outcomeFilter}
            onChange={setOutcomeFilter}
          />
          <SegmentedControl
            layoutId="analyze-segment-pill"
            size="sm"
            options={SEGMENT_OPTIONS}
            value={segmentFilter}
            onChange={setSegmentFilter}
          />
        </div>
      </div>

      {/* Analysis Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        {filteredAndSorted.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No trades match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#090e16]/85 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3.5">Symbol</th>
                  <th className="px-3 py-3.5">Entry → Exit</th>
                  <th className="px-3 py-3.5 text-right">Capital Used</th>
                  <th className="px-3 py-3.5 text-right">P&amp;L (₹)</th>
                  <th className="px-3 py-3.5 text-right">% P&amp;L</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                <AnimatePresence initial={false}>
                  {filteredAndSorted.map((trade, index) => {
                    const capitalUsed = computeCapitalUsed(trade)
                    const pnl = getTradePnl(trade)
                    const pnlPct = getTradePnlPercent(trade)
                    const outcome = getTradeOutcome(trade)
                    const isClosed = pnl !== null
                    const isProfit = outcome === 'PROFIT'
                    const isLoss = outcome === 'LOSS'
                    const isFno = trade.segment === 'FNO'

                    return (
                      <motion.tr
                        key={trade.trade_id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        whileHover={{ x: 3, backgroundColor: 'rgba(59, 130, 246, 0.06)' }}
                        transition={{
                          delay: Math.min(index * 0.015, 0.12),
                          duration: 0.22,
                          ease: SMOOTH_EASE,
                        }}
                        onClick={() => onViewTrade(trade)}
                        className="group relative cursor-pointer transition-colors duration-200"
                      >
                        <td className="relative px-4 py-3.5">
                          <span
                            className={`absolute top-2 bottom-2 left-0 w-1 origin-center scale-y-0 rounded-r-full transition-transform duration-200 group-hover:scale-y-100 ${
                              isProfit ? 'bg-emerald-400' : isLoss ? 'bg-rose-400' : 'bg-blue-400'
                            }`}
                          />
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-white transition-colors group-hover:text-blue-300">
                              {trade.symbol}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                isFno
                                  ? 'border-sky-500/35 bg-sky-500/15 text-sky-200'
                                  : 'border-indigo-500/35 bg-indigo-500/15 text-indigo-200'
                              }`}
                            >
                              {isFno ? <Zap className="h-2.5 w-2.5" /> : <Landmark className="h-2.5 w-2.5" />}
                              {trade.segment}
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-slate-400">
                            {trade.position_side} · Qty {trade.position_size}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 font-mono text-xs tabular-nums">
                          <div className="text-slate-200">
                            {formatPrice(trade.entry_price)} →{' '}
                            {isClosed ? formatPrice(trade.exit_price) : 'Open'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatDateTime(trade.entry_datetime)}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-slate-200 tabular-nums">
                          {formatINR(capitalUsed)}
                        </td>

                        <td className="px-3 py-3.5 text-right font-mono text-sm font-bold tabular-nums">
                          {isClosed ? (
                            <span className={isProfit ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-slate-300'}>
                              {formatINR(pnl, { signed: true })}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                              OPEN
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5 text-right font-mono text-xs font-bold tabular-nums">
                          {pnlPct !== null ? (
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 ${
                                isProfit
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : isLoss
                                    ? 'bg-rose-500/15 text-rose-300'
                                    : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {formatPercent(pnlPct, { signed: true })}
                            </span>
                          ) : (
                            <span className="font-normal text-slate-500">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            {!isClosed && (
                              <motion.button
                                whileHover={BUTTON_HOVER}
                                whileTap={BUTTON_TAP}
                                type="button"
                                onClick={() => onCloseTrade(trade)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-400/40 bg-blue-500/15 px-2 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-500/30"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Close
                              </motion.button>
                            )}
                            <motion.button
                              whileHover={{ scale: 1.12 }}
                              whileTap={{ scale: 0.92 }}
                              type="button"
                              onClick={() => onViewTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-blue-300"
                              title="View journal"
                            >
                              <BookOpenText className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                              type="button"
                              onClick={() => onEditTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                              title="Edit trade"
                            >
                              <SquarePen className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                              type="button"
                              onClick={() => onDeleteTrade(trade)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                              title="Delete trade"
                            >
                              <Trash2 className="h-4 w-4" />
                            </motion.button>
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

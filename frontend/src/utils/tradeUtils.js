const inrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrFlexibleFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 2,
})

export function formatINR(value, { signed = false, compact = false } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  const absFormatted = compact
    ? inrCompactFormatter.format(Math.abs(num))
    : inrFormatter.format(Math.abs(num))
  if (num < 0) {
    return `-₹${absFormatted}`
  }
  if (signed && num > 0) {
    return `+₹${absFormatted}`
  }
  return `₹${absFormatted}`
}

export function formatPrice(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  return `₹${inrFlexibleFormatter.format(Number(value))}`
}

export function formatNumberFlexible(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  return inrFlexibleFormatter.format(Number(value))
}

export function formatPercent(value, { signed = false } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  const prefix = signed && num > 0 ? '+' : ''
  return `${prefix}${num.toFixed(2)}%`
}

export function formatDate(isoDate) {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(isoDatetime) {
  if (!isoDatetime) return '—'
  const dt = new Date(isoDatetime)
  if (Number.isNaN(dt.getTime())) return isoDatetime
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function toDateTimeInputValue(isoDatetime) {
  if (!isoDatetime) return ''
  return isoDatetime.slice(0, 16)
}

export function toBackendDateTime(inputVal) {
  if (!inputVal) return null
  return inputVal.length === 16 ? `${inputVal}:00` : inputVal
}

export function nowDateTimeInputValue() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

export function todayDateValue() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Mirrors backend TradeCalculations.computeMetrics for instant live form previews.
 */
export function computeLivePnl({ positionSide, positionSize, entryPrice, exitPrice, tax }) {
  const qty = Number(positionSize)
  const entry = Number(entryPrice)
  const exit = Number(exitPrice)
  const charges = tax !== '' && tax !== null && tax !== undefined ? Number(tax) : 0

  if (!qty || qty <= 0 || !entry || entry <= 0 || !exit || exit <= 0) {
    return null
  }
  if (Number.isNaN(charges) || charges < 0) {
    return null
  }

  const diff = positionSide === 'SHORT' ? entry - exit : exit - entry
  const grossPnl = diff * qty
  const netPnl = grossPnl - charges
  const capital = entry * qty
  const returnPercent = capital > 0 ? (netPnl * 100) / capital : 0

  return {
    grossPnl: Number(grossPnl.toFixed(2)),
    netPnl: Number(netPnl.toFixed(2)),
    returnPercent: Number(returnPercent.toFixed(2)),
  }
}

export function computeCapitalUsed(trade) {
  if (!trade) return 0
  const entry = Number(trade.entry_price)
  const qty = Number(trade.position_size)
  if (!Number.isFinite(entry) || !Number.isFinite(qty)) return 0
  return Number((entry * qty).toFixed(2))
}

export function getTradePnl(trade) {
  if (!trade || trade.status !== 'CLOSED' || trade.net_pnl === null || trade.net_pnl === undefined) {
    return null
  }
  return Number(trade.net_pnl)
}

export function getTradePnlPercent(trade) {
  if (!trade || trade.status !== 'CLOSED') return null
  if (trade.return_percent !== null && trade.return_percent !== undefined) {
    return Number(trade.return_percent)
  }
  const capital = computeCapitalUsed(trade)
  const pnl = getTradePnl(trade)
  if (pnl === null || capital <= 0) return null
  return Number(((pnl * 100) / capital).toFixed(2))
}

export function getTradeOutcome(trade) {
  const pnl = getTradePnl(trade)
  if (pnl === null) return 'OPEN'
  if (pnl > 0) return 'PROFIT'
  if (pnl < 0) return 'LOSS'
  return 'BREAKEVEN'
}

export function computeTodayStats(trades = [], targetDate = todayDateValue()) {
  const dayTrades = targetDate ? trades.filter((t) => t.trade_date === targetDate) : trades
  let grossPnl = 0
  let totalTax = 0
  let netPnl = 0
  let closedCapital = 0
  let wins = 0
  let losses = 0
  let openCount = 0
  let totalWinAmount = 0
  let totalLossAmount = 0

  for (const t of dayTrades) {
    if (t.tax !== null && t.tax !== undefined) {
      totalTax += Number(t.tax)
    }
    const pnl = getTradePnl(t)
    if (pnl === null) {
      openCount++
      continue
    }
    closedCapital += computeCapitalUsed(t)
    grossPnl += t.gross_pnl !== null && t.gross_pnl !== undefined ? Number(t.gross_pnl) : pnl
    netPnl += pnl
    if (pnl > 0) {
      wins++
      totalWinAmount += pnl
    } else if (pnl < 0) {
      losses++
      totalLossAmount += Math.abs(pnl)
    }
  }

  const closedCount = dayTrades.length - openCount
  const winRate = closedCount > 0 ? (wins * 100) / closedCount : 0
  const returnPercent = closedCapital > 0 ? (netPnl * 100) / closedCapital : 0
  const avgWin = wins > 0 ? totalWinAmount / wins : 0
  const avgLoss = losses > 0 ? totalLossAmount / losses : 0
  const rrRatio = avgWin > 0 && avgLoss > 0 ? Number((avgWin / avgLoss).toFixed(1)) : null

  return {
    today: targetDate,
    todayCount: dayTrades.length,
    openCount,
    closedCount,
    wins,
    losses,
    winRate: Number(winRate.toFixed(1)),
    grossPnl: Number(grossPnl.toFixed(2)),
    totalTax: Number(totalTax.toFixed(2)),
    todayNetPnl: Number(netPnl.toFixed(2)),
    returnPercent: Number(returnPercent.toFixed(2)),
    rrRatio,
  }
}

/**
 * Sorts trades on client-derived metrics (profit, loss, pnl_percent, capital_used, trade_date).
 */
export function sortTrades(trades = [], sortBy = 'trade_date', sortDir = 'desc') {
  const dir = sortDir === 'asc' ? 1 : -1

  return trades.slice().sort((a, b) => {
    if (sortBy === 'capital_used') {
      const diff = computeCapitalUsed(a) - computeCapitalUsed(b)
      return diff !== 0 ? diff * dir : (b.trade_id || 0) - (a.trade_id || 0)
    }

    if (sortBy === 'pnl_percent') {
      const aPct = getTradePnlPercent(a)
      const bPct = getTradePnlPercent(b)
      if (aPct === null && bPct === null) return (b.trade_id || 0) - (a.trade_id || 0)
      if (aPct === null) return 1
      if (bPct === null) return -1
      return (aPct - bPct) * dir
    }

    if (sortBy === 'profit') {
      const aPnl = getTradePnl(a)
      const bPnl = getTradePnl(b)
      if (aPnl === null && bPnl === null) return (b.trade_id || 0) - (a.trade_id || 0)
      if (aPnl === null) return 1
      if (bPnl === null) return -1
      // Profit sort: descending puts highest profits first; ascending puts lowest profits first
      return (aPnl - bPnl) * dir
    }

    if (sortBy === 'loss') {
      const aPnl = getTradePnl(a)
      const bPnl = getTradePnl(b)
      if (aPnl === null && bPnl === null) return (b.trade_id || 0) - (a.trade_id || 0)
      if (aPnl === null) return 1
      if (bPnl === null) return -1
      // Loss sort: desc puts biggest losses (most negative) first; asc reverses it
      return (bPnl - aPnl) * dir
    }

    const aDate = new Date(a.entry_datetime || a.trade_date || 0).getTime()
    const bDate = new Date(b.entry_datetime || b.trade_date || 0).getTime()
    return (aDate - bDate) * dir || ((a.trade_id || 0) - (b.trade_id || 0)) * dir
  })
}

/**
 * Builds chronological cumulative net P&L series from closed trades.
 */
export function buildCumulativeCurve(trades = []) {
  const closed = trades
    .filter((t) => t.status === 'CLOSED' && t.net_pnl !== null && t.net_pnl !== undefined)
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.exit_datetime || a.trade_date).getTime()
      const bTime = new Date(b.exit_datetime || b.trade_date).getTime()
      return aTime - bTime || a.trade_id - b.trade_id
    })

  let cumulative = 0
  return closed.map((trade, index) => {
    cumulative += Number(trade.net_pnl)
    return {
      index: index + 1,
      tradeId: trade.trade_id,
      symbol: trade.symbol,
      date: trade.trade_date,
      tradePnl: Number(trade.net_pnl),
      cumulativePnl: Number(cumulative.toFixed(2)),
    }
  })
}

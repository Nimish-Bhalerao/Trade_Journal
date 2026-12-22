import { describe, expect, it } from 'vitest'
import {
  buildCumulativeCurve,
  computeCapitalUsed,
  computeLivePnl,
  computeTodayStats,
  formatINR,
  formatPrice,
  sortTrades,
  toBackendDateTime,
} from '../utils/tradeUtils'

describe('tradeUtils', () => {
  it('computes gross, net P&L, capital used, and ROI accurately', () => {
    const longWin = computeLivePnl({
      positionSide: 'LONG',
      positionSize: 10,
      entryPrice: 1200,
      exitPrice: 1260,
      tax: 25,
    })
    expect(longWin).toEqual({
      grossPnl: 600,
      netPnl: 575,
      returnPercent: 4.79,
    })

    expect(computeCapitalUsed({ entry_price: 1200, position_size: 10 })).toBe(12000)
  })

  it('computes today net P&L, win rate, RR, and trade count', () => {
    const stats = computeTodayStats(
      [
        { trade_id: 1, trade_date: '2026-12-22', entry_price: 100, position_size: 10, status: 'CLOSED', gross_pnl: 520, tax: 20, net_pnl: 500 },
        { trade_id: 2, trade_date: '2026-12-22', entry_price: 100, position_size: 10, status: 'CLOSED', gross_pnl: -140, tax: 10, net_pnl: -150 },
        { trade_id: 3, trade_date: '2026-12-22', entry_price: 100, position_size: 10, status: 'OPEN', net_pnl: null },
        { trade_id: 4, trade_date: '2026-12-21', entry_price: 100, position_size: 10, status: 'CLOSED', net_pnl: 999 },
      ],
      '2026-12-22',
    )
    expect(stats.today).toBe('2026-12-22')
    expect(stats.todayCount).toBe(3)
    expect(stats.wins).toBe(1)
    expect(stats.losses).toBe(1)
    expect(stats.todayNetPnl).toBe(350)
    expect(stats.grossPnl).toBe(380)
    expect(stats.totalTax).toBe(30)
    expect(stats.rrRatio).toBe(3.3)
  })

  it('sorts trades by profit, loss, pnl_percent, and capital_used', () => {
    const sample = [
      { trade_id: 1, status: 'CLOSED', entry_price: 100, position_size: 10, net_pnl: 200, return_percent: 20 },
      { trade_id: 2, status: 'CLOSED', entry_price: 500, position_size: 10, net_pnl: -400, return_percent: -8 },
      { trade_id: 3, status: 'CLOSED', entry_price: 200, position_size: 50, net_pnl: 1000, return_percent: 10 },
      { trade_id: 4, status: 'OPEN', entry_price: 300, position_size: 5, net_pnl: null, return_percent: null },
    ]

    expect(sortTrades(sample, 'profit', 'desc').map((t) => t.trade_id)).toEqual([3, 1, 2, 4])
    expect(sortTrades(sample, 'loss', 'desc').map((t) => t.trade_id)).toEqual([2, 1, 3, 4])
    expect(sortTrades(sample, 'pnl_percent', 'desc').map((t) => t.trade_id)).toEqual([1, 3, 2, 4])
    expect(sortTrades(sample, 'capital_used', 'desc').map((t) => t.trade_id)).toEqual([3, 2, 4, 1])
  })

  it('builds chronological cumulative P&L curve and formats INR', () => {
    const curve = buildCumulativeCurve([
      { trade_id: 2, symbol: 'NIFTY', status: 'CLOSED', exit_datetime: '2026-12-22T14:00:00', net_pnl: -200 },
      { trade_id: 3, symbol: 'TCS', status: 'OPEN', exit_datetime: null, net_pnl: null },
      { trade_id: 1, symbol: 'RELIANCE', status: 'CLOSED', exit_datetime: '2026-12-21T15:00:00', net_pnl: 575 },
    ])
    expect(curve).toHaveLength(2)
    expect(curve[0].cumulativePnl).toBe(575)
    expect(curve[1].cumulativePnl).toBe(375)
    expect(formatINR(12500, { signed: true })).toBe('+₹12,500.00')
    expect(formatPrice(1200)).toBe('₹1,200')
    expect(formatPrice(120.75)).toBe('₹120.75')
    expect(toBackendDateTime('2026-12-22T09:30')).toBe('2026-12-22T09:30:00')
  })
})

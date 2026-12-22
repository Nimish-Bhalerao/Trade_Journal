package com.tradejournal.backend.dto;

import com.tradejournal.backend.domain.Segment;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Aggregated P&L and win/loss summary across matching trades.
 */
public record TradeSummaryResponse(
        long totalTrades,
        long openTrades,
        long closedTrades,
        long winningTrades,
        long losingTrades,
        long breakevenTrades,
        BigDecimal winRatePercent,
        BigDecimal totalGrossPnl,
        BigDecimal totalTax,
        BigDecimal totalNetPnl,
        BigDecimal averageNetPnl,
        BigDecimal bestTradeNetPnl,
        BigDecimal worstTradeNetPnl,
        Map<Segment, SegmentBreakdown> bySegment
) {
    /**
     * Segment-level trade count and net P&L summary.
     */
    public record SegmentBreakdown(
            long totalTrades,
            long openTrades,
            long closedTrades,
            BigDecimal totalNetPnl
    ) {
    }
}

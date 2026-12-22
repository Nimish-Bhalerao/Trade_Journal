package com.tradejournal.backend.dto;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.domain.TradeStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Trade journal response DTO containing all 14 persisted fields plus derived P&L metrics.
 */
public record TradeResponse(
        Long tradeId,
        String symbol,
        Segment segment,
        PositionSide positionSide,
        Long positionSize,
        LocalDate tradeDate,
        LocalDateTime entryDatetime,
        BigDecimal entryPrice,
        LocalDateTime exitDatetime,
        BigDecimal exitPrice,
        String entryReason,
        String expectation,
        String exitReason,
        BigDecimal tax,
        TradeStatus status,
        BigDecimal grossPnl,
        BigDecimal netPnl,
        BigDecimal returnPercent
) {
}

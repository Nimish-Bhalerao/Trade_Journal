package com.tradejournal.backend.service;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Trade;
import com.tradejournal.backend.domain.TradeStatus;
import com.tradejournal.backend.dto.TradeResponse;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Shared P&L and response mapping calculations for trades.
 */
public final class TradeCalculations {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private TradeCalculations() {
    }

    public record TradeMetrics(
            TradeStatus status,
            BigDecimal grossPnl,
            BigDecimal netPnl,
            BigDecimal returnPercent
    ) {
    }

    public static TradeMetrics computeMetrics(Trade trade) {
        if (!trade.isClosed()) {
            return new TradeMetrics(TradeStatus.OPEN, null, null, null);
        }

        BigDecimal priceDiff = trade.getPositionSide() == PositionSide.LONG
                ? trade.getExitPrice().subtract(trade.getEntryPrice())
                : trade.getEntryPrice().subtract(trade.getExitPrice());

        BigDecimal quantity = BigDecimal.valueOf(trade.getPositionSize());
        BigDecimal grossPnl = priceDiff.multiply(quantity).setScale(2, RoundingMode.HALF_UP);

        BigDecimal tax = trade.getTax() != null ? trade.getTax() : BigDecimal.ZERO;
        BigDecimal netPnl = grossPnl.subtract(tax).setScale(2, RoundingMode.HALF_UP);

        BigDecimal capitalDeployed = trade.getEntryPrice().multiply(quantity);
        BigDecimal returnPercent = capitalDeployed.signum() > 0
                ? netPnl.multiply(HUNDRED).divide(capitalDeployed, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return new TradeMetrics(TradeStatus.CLOSED, grossPnl, netPnl, returnPercent);
    }

    public static TradeResponse toResponse(Trade trade) {
        TradeMetrics metrics = computeMetrics(trade);
        return new TradeResponse(
                trade.getTradeId(),
                trade.getSymbol(),
                trade.getSegment(),
                trade.getPositionSide(),
                trade.getPositionSize(),
                trade.getTradeDate(),
                trade.getEntryDatetime(),
                trade.getEntryPrice(),
                trade.getExitDatetime(),
                trade.getExitPrice(),
                trade.getEntryReason(),
                trade.getExpectation(),
                trade.getExitReason(),
                trade.getTax(),
                metrics.status(),
                metrics.grossPnl(),
                metrics.netPnl(),
                metrics.returnPercent()
        );
    }
}

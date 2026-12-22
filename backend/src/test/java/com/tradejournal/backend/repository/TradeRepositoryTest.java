package com.tradejournal.backend.repository;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.domain.Trade;
import com.tradejournal.backend.domain.TradeStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class TradeRepositoryTest {

    @Autowired
    private TradeRepository tradeRepository;

    @Test
    void savesTradesAndFiltersBySpecifications() {
        Trade openEquity = buildTrade("RELIANCE", Segment.EQUITY, PositionSide.LONG,
                LocalDate.of(2026, 12, 20), false);
        Trade closedFno = buildTrade("NIFTY", Segment.FNO, PositionSide.SHORT,
                LocalDate.of(2026, 12, 22), true);

        Trade savedOpen = tradeRepository.save(openEquity);
        Trade savedClosed = tradeRepository.save(closedFno);

        assertThat(savedOpen.getTradeId()).isNotNull();
        assertThat(savedClosed.getTradeId()).isGreaterThan(savedOpen.getTradeId());

        List<Trade> openResults = tradeRepository.findAll(
                TradeSpecifications.withFilters(null, Segment.EQUITY, null, TradeStatus.OPEN, null, null));
        assertThat(openResults).extracting(Trade::getSymbol).containsExactly("RELIANCE");

        List<Trade> closedResults = tradeRepository.findAll(
                TradeSpecifications.withFilters("nif", Segment.FNO, PositionSide.SHORT, TradeStatus.CLOSED,
                        LocalDate.of(2026, 12, 21), LocalDate.of(2026, 12, 22)));
        assertThat(closedResults).extracting(Trade::getSymbol).containsExactly("NIFTY");
    }

    private static Trade buildTrade(
            String symbol,
            Segment segment,
            PositionSide side,
            LocalDate tradeDate,
            boolean closed
    ) {
        Trade trade = new Trade();
        trade.setSymbol(symbol);
        trade.setSegment(segment);
        trade.setPositionSide(side);
        trade.setPositionSize(50L);
        trade.setTradeDate(tradeDate);
        trade.setEntryDatetime(tradeDate.atTime(9, 30));
        trade.setEntryPrice(new BigDecimal("1000.00"));
        trade.setEntryReason("Breakout above previous day high");
        trade.setExpectation("1:2 risk reward move");
        if (closed) {
            trade.setExitDatetime(tradeDate.atTime(14, 15));
            trade.setExitPrice(new BigDecimal("950.00"));
            trade.setExitReason("Target hit");
            trade.setTax(new BigDecimal("45.50"));
        }
        return trade;
    }
}

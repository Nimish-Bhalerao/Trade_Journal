package com.tradejournal.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * JPA entity representing a trade journal entry stored in MySQL table {@code trades}.
 */
@Entity
@Table(
        name = "trades",
        indexes = {
                @Index(name = "idx_trades_symbol", columnList = "symbol"),
                @Index(name = "idx_trades_trade_date", columnList = "trade_date"),
                @Index(name = "idx_trades_segment", columnList = "segment")
        }
)
public class Trade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trade_id")
    private Long tradeId;

    @Column(name = "symbol", nullable = false, length = 64)
    private String symbol;

    @Enumerated(EnumType.STRING)
    @Column(name = "segment", nullable = false, length = 16)
    private Segment segment;

    @Enumerated(EnumType.STRING)
    @Column(name = "position_side", nullable = false, length = 16)
    private PositionSide positionSide;

    @Column(name = "position_size", nullable = false)
    private Long positionSize;

    @Column(name = "trade_date", nullable = false)
    private LocalDate tradeDate;

    @Column(name = "entry_datetime", nullable = false)
    private LocalDateTime entryDatetime;

    @Column(name = "entry_price", nullable = false, precision = 15, scale = 4)
    private BigDecimal entryPrice;

    @Column(name = "exit_datetime")
    private LocalDateTime exitDatetime;

    @Column(name = "exit_price", precision = 15, scale = 4)
    private BigDecimal exitPrice;

    @Column(name = "entry_reason", nullable = false, columnDefinition = "TEXT")
    private String entryReason;

    @Column(name = "expectation", nullable = false, columnDefinition = "TEXT")
    private String expectation;

    @Column(name = "exit_reason", columnDefinition = "TEXT")
    private String exitReason;

    @Column(name = "tax", precision = 15, scale = 4)
    private BigDecimal tax;

    public Trade() {
    }

    public boolean isClosed() {
        return exitDatetime != null && exitPrice != null;
    }

    public Long getTradeId() {
        return tradeId;
    }

    public void setTradeId(Long tradeId) {
        this.tradeId = tradeId;
    }

    public String getSymbol() {
        return symbol;
    }

    public void setSymbol(String symbol) {
        this.symbol = symbol;
    }

    public Segment getSegment() {
        return segment;
    }

    public void setSegment(Segment segment) {
        this.segment = segment;
    }

    public PositionSide getPositionSide() {
        return positionSide;
    }

    public void setPositionSide(PositionSide positionSide) {
        this.positionSide = positionSide;
    }

    public Long getPositionSize() {
        return positionSize;
    }

    public void setPositionSize(Long positionSize) {
        this.positionSize = positionSize;
    }

    public LocalDate getTradeDate() {
        return tradeDate;
    }

    public void setTradeDate(LocalDate tradeDate) {
        this.tradeDate = tradeDate;
    }

    public LocalDateTime getEntryDatetime() {
        return entryDatetime;
    }

    public void setEntryDatetime(LocalDateTime entryDatetime) {
        this.entryDatetime = entryDatetime;
    }

    public BigDecimal getEntryPrice() {
        return entryPrice;
    }

    public void setEntryPrice(BigDecimal entryPrice) {
        this.entryPrice = entryPrice;
    }

    public LocalDateTime getExitDatetime() {
        return exitDatetime;
    }

    public void setExitDatetime(LocalDateTime exitDatetime) {
        this.exitDatetime = exitDatetime;
    }

    public BigDecimal getExitPrice() {
        return exitPrice;
    }

    public void setExitPrice(BigDecimal exitPrice) {
        this.exitPrice = exitPrice;
    }

    public String getEntryReason() {
        return entryReason;
    }

    public void setEntryReason(String entryReason) {
        this.entryReason = entryReason;
    }

    public String getExpectation() {
        return expectation;
    }

    public void setExpectation(String expectation) {
        this.expectation = expectation;
    }

    public String getExitReason() {
        return exitReason;
    }

    public void setExitReason(String exitReason) {
        this.exitReason = exitReason;
    }

    public BigDecimal getTax() {
        return tax;
    }

    public void setTax(BigDecimal tax) {
        this.tax = tax;
    }
}

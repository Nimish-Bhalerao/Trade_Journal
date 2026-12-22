package com.tradejournal.backend.service;

import com.tradejournal.backend.config.NseProperties;
import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.domain.Trade;
import com.tradejournal.backend.domain.TradeStatus;
import com.tradejournal.backend.dto.CloseTradeRequest;
import com.tradejournal.backend.dto.TradePageResponse;
import com.tradejournal.backend.dto.TradeRequest;
import com.tradejournal.backend.dto.TradeResponse;
import com.tradejournal.backend.dto.TradeSummaryResponse;
import com.tradejournal.backend.dto.TradeSummaryResponse.SegmentBreakdown;
import com.tradejournal.backend.exception.BadRequestException;
import com.tradejournal.backend.exception.ResourceNotFoundException;
import com.tradejournal.backend.repository.TradeRepository;
import com.tradejournal.backend.repository.TradeSpecifications;
import com.tradejournal.backend.service.TradeCalculations.TradeMetrics;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Business logic for creating, updating, closing, querying, deleting, and summarizing trades.
 */
@Service
public class TradeService {

    private static final BigDecimal ZERO_2DP = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final TradeRepository tradeRepository;
    private final NseSymbolService nseSymbolService;
    private final NseProperties nseProperties;

    public TradeService(
            TradeRepository tradeRepository,
            NseSymbolService nseSymbolService,
            NseProperties nseProperties
    ) {
        this.tradeRepository = tradeRepository;
        this.nseSymbolService = nseSymbolService;
        this.nseProperties = nseProperties;
    }

    @Transactional
    public TradeResponse createTrade(TradeRequest request, Boolean validateSymbol) {
        String normalizedSymbol = normalizeSymbol(request.symbol());
        validateExitPairAndTimeline(request.entryDatetime(), request.exitDatetime(), request.exitPrice());
        validateSymbolIfEnabled(normalizedSymbol, request.segment(), validateSymbol);

        Trade trade = new Trade();
        applyRequest(trade, normalizedSymbol, request);
        Trade saved = tradeRepository.save(trade);
        return TradeCalculations.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public TradeResponse getTradeById(Long tradeId) {
        Trade trade = findTradeOrThrow(tradeId);
        return TradeCalculations.toResponse(trade);
    }

    @Transactional(readOnly = true)
    public TradePageResponse listTrades(
            String symbol,
            Segment segment,
            PositionSide positionSide,
            TradeStatus status,
            LocalDate fromDate,
            LocalDate toDate,
            Pageable pageable
    ) {
        validateDateRange(fromDate, toDate);
        Specification<Trade> spec = TradeSpecifications.withFilters(
                symbol, segment, positionSide, status, fromDate, toDate);
        Page<Trade> page = tradeRepository.findAll(spec, pageable);
        List<TradeResponse> items = page.getContent().stream()
                .map(TradeCalculations::toResponse)
                .toList();
        return new TradePageResponse(
                items,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages()
        );
    }

    @Transactional
    public TradeResponse updateTrade(Long tradeId, TradeRequest request, Boolean validateSymbol) {
        Trade trade = findTradeOrThrow(tradeId);
        String normalizedSymbol = normalizeSymbol(request.symbol());
        validateExitPairAndTimeline(request.entryDatetime(), request.exitDatetime(), request.exitPrice());
        validateSymbolIfEnabled(normalizedSymbol, request.segment(), validateSymbol);

        applyRequest(trade, normalizedSymbol, request);
        Trade updated = tradeRepository.save(trade);
        return TradeCalculations.toResponse(updated);
    }

    @Transactional
    public TradeResponse closeTrade(Long tradeId, CloseTradeRequest request) {
        Trade trade = findTradeOrThrow(tradeId);
        if (request.exitDatetime().isBefore(trade.getEntryDatetime())) {
            throw new BadRequestException("exit_datetime cannot be earlier than entry_datetime.");
        }

        trade.setExitDatetime(request.exitDatetime());
        trade.setExitPrice(request.exitPrice());
        if (request.exitReason() != null) {
            trade.setExitReason(blankToNull(request.exitReason()));
        }
        if (request.tax() != null) {
            trade.setTax(request.tax());
        }
        Trade saved = tradeRepository.save(trade);
        return TradeCalculations.toResponse(saved);
    }

    @Transactional
    public void deleteTrade(Long tradeId) {
        Trade trade = findTradeOrThrow(tradeId);
        tradeRepository.delete(trade);
    }

    @Transactional(readOnly = true)
    public TradeSummaryResponse getSummary(
            String symbol,
            Segment segment,
            PositionSide positionSide,
            TradeStatus status,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        validateDateRange(fromDate, toDate);
        Specification<Trade> spec = TradeSpecifications.withFilters(
                symbol, segment, positionSide, status, fromDate, toDate);
        List<Trade> trades = tradeRepository.findAll(spec);

        long totalTrades = trades.size();
        long openTrades = 0;
        long closedTrades = 0;
        long winningTrades = 0;
        long losingTrades = 0;
        long breakevenTrades = 0;

        BigDecimal totalGrossPnl = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;
        BigDecimal totalNetPnl = BigDecimal.ZERO;
        BigDecimal bestTradeNetPnl = null;
        BigDecimal worstTradeNetPnl = null;

        Map<Segment, SegmentAccumulator> segmentBuckets = new EnumMap<>(Segment.class);

        for (Trade trade : trades) {
            TradeMetrics metrics = TradeCalculations.computeMetrics(trade);
            SegmentAccumulator bucket = segmentBuckets.computeIfAbsent(
                    trade.getSegment(), ignored -> new SegmentAccumulator());
            bucket.totalTrades++;

            if (trade.getTax() != null) {
                totalTax = totalTax.add(trade.getTax());
            }

            if (metrics.status() == TradeStatus.OPEN) {
                openTrades++;
                bucket.openTrades++;
                continue;
            }

            closedTrades++;
            bucket.closedTrades++;
            BigDecimal netPnl = metrics.netPnl();
            totalGrossPnl = totalGrossPnl.add(metrics.grossPnl());
            totalNetPnl = totalNetPnl.add(netPnl);
            bucket.totalNetPnl = bucket.totalNetPnl.add(netPnl);

            int cmp = netPnl.compareTo(BigDecimal.ZERO);
            if (cmp > 0) {
                winningTrades++;
            } else if (cmp < 0) {
                losingTrades++;
            } else {
                breakevenTrades++;
            }

            if (bestTradeNetPnl == null || netPnl.compareTo(bestTradeNetPnl) > 0) {
                bestTradeNetPnl = netPnl;
            }
            if (worstTradeNetPnl == null || netPnl.compareTo(worstTradeNetPnl) < 0) {
                worstTradeNetPnl = netPnl;
            }
        }

        BigDecimal winRatePercent = closedTrades > 0
                ? BigDecimal.valueOf(winningTrades)
                        .multiply(HUNDRED)
                        .divide(BigDecimal.valueOf(closedTrades), 2, RoundingMode.HALF_UP)
                : ZERO_2DP;

        BigDecimal averageNetPnl = closedTrades > 0
                ? totalNetPnl.divide(BigDecimal.valueOf(closedTrades), 2, RoundingMode.HALF_UP)
                : ZERO_2DP;

        Map<Segment, SegmentBreakdown> bySegment = new EnumMap<>(Segment.class);
        for (Map.Entry<Segment, SegmentAccumulator> entry : segmentBuckets.entrySet()) {
            SegmentAccumulator acc = entry.getValue();
            bySegment.put(entry.getKey(), new SegmentBreakdown(
                    acc.totalTrades,
                    acc.openTrades,
                    acc.closedTrades,
                    acc.totalNetPnl.setScale(2, RoundingMode.HALF_UP)
            ));
        }

        return new TradeSummaryResponse(
                totalTrades,
                openTrades,
                closedTrades,
                winningTrades,
                losingTrades,
                breakevenTrades,
                winRatePercent,
                totalGrossPnl.setScale(2, RoundingMode.HALF_UP),
                totalTax.setScale(2, RoundingMode.HALF_UP),
                totalNetPnl.setScale(2, RoundingMode.HALF_UP),
                averageNetPnl,
                bestTradeNetPnl != null ? bestTradeNetPnl.setScale(2, RoundingMode.HALF_UP) : null,
                worstTradeNetPnl != null ? worstTradeNetPnl.setScale(2, RoundingMode.HALF_UP) : null,
                bySegment
        );
    }

    private Trade findTradeOrThrow(Long tradeId) {
        return tradeRepository.findById(tradeId)
                .orElseThrow(() -> new ResourceNotFoundException("Trade not found with trade_id=" + tradeId));
    }

    private void applyRequest(Trade trade, String normalizedSymbol, TradeRequest request) {
        trade.setSymbol(normalizedSymbol);
        trade.setSegment(request.segment());
        trade.setPositionSide(request.positionSide());
        trade.setPositionSize(request.positionSize());
        trade.setTradeDate(request.tradeDate());
        trade.setEntryDatetime(request.entryDatetime());
        trade.setEntryPrice(request.entryPrice());
        trade.setExitDatetime(request.exitDatetime());
        trade.setExitPrice(request.exitPrice());
        trade.setEntryReason(request.entryReason().trim());
        trade.setExpectation(request.expectation().trim());
        trade.setExitReason(blankToNull(request.exitReason()));
        trade.setTax(request.tax());
    }

    private void validateSymbolIfEnabled(String normalizedSymbol, Segment segment, Boolean validateSymbol) {
        boolean shouldValidate = validateSymbol != null
                ? validateSymbol
                : nseProperties.validateSymbolOnTrade();
        if (shouldValidate && !nseSymbolService.isValidSymbol(normalizedSymbol, segment)) {
            throw new BadRequestException(
                    "Symbol '" + normalizedSymbol + "' was not found in NSE " + segment + " master list.");
        }
    }

    private static void validateExitPairAndTimeline(
            LocalDateTime entryDatetime,
            LocalDateTime exitDatetime,
            BigDecimal exitPrice
    ) {
        if ((exitDatetime == null) != (exitPrice == null)) {
            throw new BadRequestException(
                    "Both exit_datetime and exit_price must be provided together, or both omitted for an open trade.");
        }
        if (exitDatetime != null && exitDatetime.isBefore(entryDatetime)) {
            throw new BadRequestException("exit_datetime cannot be earlier than entry_datetime.");
        }
    }

    private static void validateDateRange(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw new BadRequestException("to_date cannot be earlier than from_date.");
        }
    }

    private static String normalizeSymbol(String raw) {
        return raw.trim().toUpperCase(Locale.ROOT);
    }

    private static String blankToNull(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim();
    }

    private static final class SegmentAccumulator {
        long totalTrades;
        long openTrades;
        long closedTrades;
        BigDecimal totalNetPnl = BigDecimal.ZERO;
    }
}

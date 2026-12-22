package com.tradejournal.backend.controller;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.domain.TradeStatus;
import com.tradejournal.backend.dto.CloseTradeRequest;
import com.tradejournal.backend.dto.TradePageResponse;
import com.tradejournal.backend.dto.TradeRequest;
import com.tradejournal.backend.dto.TradeResponse;
import com.tradejournal.backend.dto.TradeSummaryResponse;
import com.tradejournal.backend.exception.BadRequestException;
import com.tradejournal.backend.service.TradeService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDate;
import java.util.Map;

/**
 * REST endpoints for logging, querying, updating, closing, deleting, and summarizing trades.
 */
@RestController
@RequestMapping("/api/trades")
public class TradeController {

    private static final Map<String, String> SORTABLE_FIELDS = Map.ofEntries(
            Map.entry("trade_id", "tradeId"),
            Map.entry("tradeId", "tradeId"),
            Map.entry("symbol", "symbol"),
            Map.entry("segment", "segment"),
            Map.entry("position_side", "positionSide"),
            Map.entry("positionSide", "positionSide"),
            Map.entry("position_size", "positionSize"),
            Map.entry("positionSize", "positionSize"),
            Map.entry("trade_date", "tradeDate"),
            Map.entry("tradeDate", "tradeDate"),
            Map.entry("entry_datetime", "entryDatetime"),
            Map.entry("entryDatetime", "entryDatetime"),
            Map.entry("entry_price", "entryPrice"),
            Map.entry("entryPrice", "entryPrice"),
            Map.entry("exit_datetime", "exitDatetime"),
            Map.entry("exitDatetime", "exitDatetime"),
            Map.entry("exit_price", "exitPrice"),
            Map.entry("exitPrice", "exitPrice"),
            Map.entry("tax", "tax")
    );

    private final TradeService tradeService;

    public TradeController(TradeService tradeService) {
        this.tradeService = tradeService;
    }

    @PostMapping
    public ResponseEntity<TradeResponse> createTrade(
            @Valid @RequestBody TradeRequest request,
            @RequestParam(name = "validate_symbol", required = false) Boolean validateSymbol
    ) {
        TradeResponse created = tradeService.createTrade(request, validateSymbol);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{tradeId}")
                .buildAndExpand(created.tradeId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public TradePageResponse listTrades(
            @RequestParam(required = false) String symbol,
            @RequestParam(required = false) Segment segment,
            @RequestParam(name = "position_side", required = false) PositionSide positionSide,
            @RequestParam(required = false) TradeStatus status,
            @RequestParam(name = "from_date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(name = "to_date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(name = "sort_by", defaultValue = "trade_date") String sortBy,
            @RequestParam(name = "sort_dir", defaultValue = "desc") String sortDir
    ) {
        Pageable pageable = buildPageable(page, size, sortBy, sortDir);
        return tradeService.listTrades(symbol, segment, positionSide, status, fromDate, toDate, pageable);
    }

    @GetMapping("/summary")
    public TradeSummaryResponse getSummary(
            @RequestParam(required = false) String symbol,
            @RequestParam(required = false) Segment segment,
            @RequestParam(name = "position_side", required = false) PositionSide positionSide,
            @RequestParam(required = false) TradeStatus status,
            @RequestParam(name = "from_date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(name = "to_date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return tradeService.getSummary(symbol, segment, positionSide, status, fromDate, toDate);
    }

    @GetMapping("/{tradeId}")
    public TradeResponse getTradeById(@PathVariable Long tradeId) {
        return tradeService.getTradeById(tradeId);
    }

    @PutMapping("/{tradeId}")
    public TradeResponse updateTrade(
            @PathVariable Long tradeId,
            @Valid @RequestBody TradeRequest request,
            @RequestParam(name = "validate_symbol", required = false) Boolean validateSymbol
    ) {
        return tradeService.updateTrade(tradeId, request, validateSymbol);
    }

    @PatchMapping("/{tradeId}/close")
    public TradeResponse closeTrade(
            @PathVariable Long tradeId,
            @Valid @RequestBody CloseTradeRequest request
    ) {
        return tradeService.closeTrade(tradeId, request);
    }

    @DeleteMapping("/{tradeId}")
    public ResponseEntity<Void> deleteTrade(@PathVariable Long tradeId) {
        tradeService.deleteTrade(tradeId);
        return ResponseEntity.noContent().build();
    }

    private static Pageable buildPageable(int page, int size, String sortBy, String sortDir) {
        if (page < 0) {
            throw new BadRequestException("page must be >= 0.");
        }
        if (size < 1 || size > 100) {
            throw new BadRequestException("size must be between 1 and 100.");
        }
        String entityField = SORTABLE_FIELDS.get(sortBy);
        if (entityField == null) {
            throw new BadRequestException("Unsupported sort_by field '" + sortBy + "'.");
        }
        Sort.Direction direction;
        if ("asc".equalsIgnoreCase(sortDir)) {
            direction = Sort.Direction.ASC;
        } else if ("desc".equalsIgnoreCase(sortDir)) {
            direction = Sort.Direction.DESC;
        } else {
            throw new BadRequestException("sort_dir must be 'asc' or 'desc'.");
        }

        Sort sort = "tradeId".equals(entityField)
                ? Sort.by(direction, entityField)
                : Sort.by(direction, entityField).and(Sort.by(direction, "tradeId"));
        return PageRequest.of(page, size, sort);
    }
}

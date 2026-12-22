package com.tradejournal.backend.controller;

import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.dto.SymbolInfoResponse;
import com.tradejournal.backend.service.NseSymbolService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for searching and validating trading symbols from NSE India.
 */
@RestController
@RequestMapping("/api/symbols")
public class SymbolController {

    private final NseSymbolService nseSymbolService;

    public SymbolController(NseSymbolService nseSymbolService) {
        this.nseSymbolService = nseSymbolService;
    }

    @GetMapping("/search")
    public List<SymbolInfoResponse> searchSymbols(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false) Segment segment,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return nseSymbolService.searchSymbols(q, segment, limit);
    }

    @GetMapping("/{symbol}")
    public SymbolInfoResponse getSymbol(
            @PathVariable String symbol,
            @RequestParam(required = false) Segment segment
    ) {
        return nseSymbolService.getSymbol(symbol, segment);
    }

    @PostMapping("/refresh")
    public Map<String, Object> refreshSymbols() {
        return nseSymbolService.refreshCatalog();
    }
}

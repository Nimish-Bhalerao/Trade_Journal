package com.tradejournal.backend.controller;

import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.dto.SymbolInfoResponse;
import com.tradejournal.backend.exception.ExternalApiException;
import com.tradejournal.backend.exception.ResourceNotFoundException;
import com.tradejournal.backend.service.NseSymbolService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SymbolController.class)
class SymbolControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private NseSymbolService nseSymbolService;

    @Test
    void searchesFetchesAndRefreshesSymbols() throws Exception {
        SymbolInfoResponse reliance = new SymbolInfoResponse(
                "RELIANCE",
                "Reliance Industries Limited",
                Segment.EQUITY,
                "EQ",
                "INE002A01018",
                1,
                "NSE_EQUITY_MASTER"
        );

        when(nseSymbolService.searchSymbols("REL", Segment.EQUITY, 20))
                .thenReturn(List.of(reliance));
        when(nseSymbolService.getSymbol("RELIANCE", Segment.EQUITY))
                .thenReturn(reliance);
        when(nseSymbolService.refreshCatalog())
                .thenReturn(Map.of("equity_symbols_count", 2000, "fno_symbols_count", 200));

        mockMvc.perform(get("/api/symbols/search")
                        .queryParam("q", "REL")
                        .queryParam("segment", "Equity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].symbol").value("RELIANCE"))
                .andExpect(jsonPath("$[0].isin").value("INE002A01018"));

        mockMvc.perform(get("/api/symbols/RELIANCE")
                        .queryParam("segment", "EQUITY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Reliance Industries Limited"));

        mockMvc.perform(post("/api/symbols/refresh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.equity_symbols_count").value(2000));
    }

    @Test
    void mapsMissingSymbolTo404AndExternalFailureTo502() throws Exception {
        when(nseSymbolService.getSymbol("MISSING", null))
                .thenThrow(new ResourceNotFoundException("Symbol 'MISSING' not found"));
        when(nseSymbolService.searchSymbols("TCS", null, 20))
                .thenThrow(new ExternalApiException("NSE unavailable", null));

        mockMvc.perform(get("/api/symbols/MISSING"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/symbols/search").queryParam("q", "TCS"))
                .andExpect(status().isBadGateway());
    }
}

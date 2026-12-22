package com.tradejournal.backend.controller;

import com.tradejournal.backend.repository.TradeRepository;
import com.tradejournal.backend.service.NseClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TradeControllerTest {

    private static final String EQUITY_CSV = """
            SYMBOL,NAME OF COMPANY, SERIES, DATE OF LISTING, PAID UP VALUE, MARKET LOT, ISIN NUMBER, FACE VALUE
            RELIANCE,Reliance Industries Limited,EQ,29-NOV-1995,10,1,INE002A01018,10
            TCS,Tata Consultancy Services Limited,EQ,25-AUG-2004,1,1,INE467B01029,1
            """;

    private static final String FO_CSV = """
            UNDERLYING,SYMBOL,DEC-26,JAN-27
            NIFTY 50,NIFTY,65,65
            NIFTY BANK,BANKNIFTY,30,30
            """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TradeRepository tradeRepository;

    @MockitoBean
    private NseClient nseClient;

    @BeforeEach
    void setup() {
        tradeRepository.deleteAll();
        when(nseClient.fetchCsv(contains("EQUITY"))).thenReturn(EQUITY_CSV);
        when(nseClient.fetchCsv(contains("fo_mktlots"))).thenReturn(FO_CSV);
    }

    @Test
    void supportsFullOpenToCloseLifecycleAndSummaryCalculations() throws Exception {
        // 1. Create OPEN Equity LONG trade (nullable exit fields & tax)
        String openTradePayload = """
                {
                  "symbol": "reliance",
                  "segment": "Equity",
                  "position_side": "LONG",
                  "position_size": 10,
                  "trade_date": "2026-12-21",
                  "entry_datetime": "2026-12-21T09:30:00",
                  "entry_price": 1200.00,
                  "entry_reason": "VWAP pullback with volume spike",
                  "expectation": "Move toward 1260 resistance"
                }
                """;

        MvcResult createdResult = mockMvc.perform(post("/api/trades")
                        .queryParam("validate_symbol", "true")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(openTradePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.trade_id").isNumber())
                .andExpect(jsonPath("$.symbol").value("RELIANCE"))
                .andExpect(jsonPath("$.segment").value("EQUITY"))
                .andExpect(jsonPath("$.position_side").value("LONG"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.exit_datetime").value(nullValue()))
                .andExpect(jsonPath("$.gross_pnl").value(nullValue()))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(createdResult.getResponse().getContentAsString());
        long relianceId = createdJson.get("trade_id").asLong();

        // 2. Close the open trade via PATCH /close -> gross_pnl=(1260-1200)*10=600, net_pnl=575, return=4.79%
        String closePayload = """
                {
                  "exit_datetime": "2026-12-21T15:05:00",
                  "exit_price": 1260.00,
                  "exit_reason": "Reached resistance target",
                  "tax": 25.00
                }
                """;

        mockMvc.perform(patch("/api/trades/{id}/close", relianceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(closePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.gross_pnl").value(600.00))
                .andExpect(jsonPath("$.net_pnl").value(575.00))
                .andExpect(jsonPath("$.return_percent").value(4.79));

        // 3. Create CLOSED FNO SHORT losing trade -> gross_pnl=(200-220)*65=-1300, net_pnl=-1350
        String fnoLossPayload = """
                {
                  "symbol": "NIFTY26DEC24500CE",
                  "segment": "FNO",
                  "position_side": "SHORT",
                  "position_size": 65,
                  "trade_date": "2026-12-22",
                  "entry_datetime": "2026-12-22T10:15:00",
                  "entry_price": 200.00,
                  "exit_datetime": "2026-12-22T11:30:00",
                  "exit_price": 220.00,
                  "entry_reason": "Resistance rejection at 24500",
                  "expectation": "Decay down to 160",
                  "exit_reason": "Stop loss hit on breakout",
                  "tax": 50.00
                }
                """;

        mockMvc.perform(post("/api/trades")
                        .queryParam("validate_symbol", "true")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(fnoLossPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.gross_pnl").value(-1300.00))
                .andExpect(jsonPath("$.net_pnl").value(-1350.00));

        // 4. Create another OPEN trade
        String openTcsPayload = """
                {
                  "symbol": "TCS",
                  "segment": "EQUITY",
                  "position_side": "LONG",
                  "position_size": 5,
                  "trade_date": "2026-12-22",
                  "entry_datetime": "2026-12-22T13:00:00",
                  "entry_price": 4000.00,
                  "entry_reason": "Range breakout",
                  "expectation": "Swing to 4150"
                }
                """;

        mockMvc.perform(post("/api/trades")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(openTcsPayload))
                .andExpect(status().isCreated());

        // 5. Verify summary across all trades
        mockMvc.perform(get("/api/trades/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total_trades").value(3))
                .andExpect(jsonPath("$.open_trades").value(1))
                .andExpect(jsonPath("$.closed_trades").value(2))
                .andExpect(jsonPath("$.winning_trades").value(1))
                .andExpect(jsonPath("$.losing_trades").value(1))
                .andExpect(jsonPath("$.win_rate_percent").value(50.00))
                .andExpect(jsonPath("$.total_gross_pnl").value(-700.00))
                .andExpect(jsonPath("$.total_tax").value(75.00))
                .andExpect(jsonPath("$.total_net_pnl").value(-775.00))
                .andExpect(jsonPath("$.best_trade_net_pnl").value(575.00))
                .andExpect(jsonPath("$.worst_trade_net_pnl").value(-1350.00))
                .andExpect(jsonPath("$.by_segment.EQUITY.total_trades").value(2))
                .andExpect(jsonPath("$.by_segment.FNO.total_trades").value(1));

        // 6. Verify list filtering, PUT update, and DELETE
        mockMvc.perform(get("/api/trades")
                        .queryParam("segment", "Equity")
                        .queryParam("status", "OPEN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].symbol").value("TCS"));

        String updatePayload = """
                {
                  "symbol": "RELIANCE",
                  "segment": "EQUITY",
                  "position_side": "LONG",
                  "position_size": 10,
                  "trade_date": "2026-12-21",
                  "entry_datetime": "2026-12-21T09:30:00",
                  "entry_price": 1200.00,
                  "exit_datetime": "2026-12-21T15:05:00",
                  "exit_price": 1270.00,
                  "entry_reason": "VWAP pullback with volume spike",
                  "expectation": "Move toward 1270",
                  "exit_reason": "Extended target hit",
                  "tax": 25.00
                }
                """;

        mockMvc.perform(put("/api/trades/{id}", relianceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.net_pnl").value(675.00));

        mockMvc.perform(delete("/api/trades/{id}", relianceId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/trades/{id}", relianceId))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidPayloadsAndUnknownSymbolsWhenValidationEnabled() throws Exception {
        // Half-filled exit details (exit_price without exit_datetime)
        String halfExitedPayload = """
                {
                  "symbol": "TCS",
                  "segment": "EQUITY",
                  "position_side": "LONG",
                  "position_size": 5,
                  "trade_date": "2026-12-22",
                  "entry_datetime": "2026-12-22T10:00:00",
                  "entry_price": 4000.00,
                  "exit_price": 4050.00,
                  "entry_reason": "Breakout",
                  "expectation": "Target 4100"
                }
                """;

        mockMvc.perform(post("/api/trades")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(halfExitedPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());

        // Exit datetime before entry datetime
        String badTimelinePayload = """
                {
                  "symbol": "TCS",
                  "segment": "EQUITY",
                  "position_side": "LONG",
                  "position_size": 5,
                  "trade_date": "2026-12-22",
                  "entry_datetime": "2026-12-22T10:00:00",
                  "entry_price": 4000.00,
                  "exit_datetime": "2026-12-22T09:00:00",
                  "exit_price": 4050.00,
                  "entry_reason": "Breakout",
                  "expectation": "Target 4100"
                }
                """;

        mockMvc.perform(post("/api/trades")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badTimelinePayload))
                .andExpect(status().isBadRequest());

        // Missing required fields -> Bean Validation field_errors
        mockMvc.perform(post("/api/trades")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field_errors.symbol").exists())
                .andExpect(jsonPath("$.field_errors.entry_reason").exists());

        // Unknown symbol rejected when validate_symbol=true
        String unknownSymbolPayload = """
                {
                  "symbol": "FAKE_SYMBOL",
                  "segment": "EQUITY",
                  "position_side": "LONG",
                  "position_size": 5,
                  "trade_date": "2026-12-22",
                  "entry_datetime": "2026-12-22T10:00:00",
                  "entry_price": 100.00,
                  "entry_reason": "Test",
                  "expectation": "Test"
                }
                """;

        mockMvc.perform(post("/api/trades")
                        .queryParam("validate_symbol", "true")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(unknownSymbolPayload))
                .andExpect(status().isBadRequest());
    }
}

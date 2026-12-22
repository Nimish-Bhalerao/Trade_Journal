package com.tradejournal.backend.dto;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Request body for creating or updating a trade journal entry.
 * Exit fields and statutory charges may be omitted while a trade is still open.
 */
public record TradeRequest(
        @NotBlank(message = "symbol is required")
        @Size(max = 64, message = "symbol must be at most 64 characters")
        String symbol,

        @NotNull(message = "segment is required (FNO or EQUITY)")
        Segment segment,

        @NotNull(message = "position_side is required (LONG or SHORT)")
        PositionSide positionSide,

        @NotNull(message = "position_size is required")
        @Positive(message = "position_size must be greater than 0")
        Long positionSize,

        @NotNull(message = "trade_date is required")
        LocalDate tradeDate,

        @NotNull(message = "entry_datetime is required")
        LocalDateTime entryDatetime,

        @NotNull(message = "entry_price is required")
        @DecimalMin(value = "0.0001", message = "entry_price must be greater than 0")
        BigDecimal entryPrice,

        LocalDateTime exitDatetime,

        @DecimalMin(value = "0.0001", message = "exit_price must be greater than 0")
        BigDecimal exitPrice,

        @NotBlank(message = "entry_reason is required")
        String entryReason,

        @NotBlank(message = "expectation is required")
        String expectation,

        String exitReason,

        @DecimalMin(value = "0.00", message = "tax must not be negative")
        BigDecimal tax
) {
}

package com.tradejournal.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Request body for closing an open trade via PATCH.
 */
public record CloseTradeRequest(
        @NotNull(message = "exit_datetime is required")
        LocalDateTime exitDatetime,

        @NotNull(message = "exit_price is required")
        @DecimalMin(value = "0.0001", message = "exit_price must be greater than 0")
        BigDecimal exitPrice,

        String exitReason,

        @DecimalMin(value = "0.00", message = "tax must not be negative")
        BigDecimal tax
) {
}

package com.tradejournal.backend.dto;

import java.time.Instant;
import java.util.Map;

/**
 * Standard JSON error payload returned by {@link com.tradejournal.backend.exception.GlobalExceptionHandler}.
 */
public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
}

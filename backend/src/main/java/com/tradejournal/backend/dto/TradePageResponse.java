package com.tradejournal.backend.dto;

import java.util.List;

/**
 * Paginated response wrapper for trade listings.
 */
public record TradePageResponse(
        List<TradeResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}

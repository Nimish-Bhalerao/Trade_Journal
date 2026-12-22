package com.tradejournal.backend.dto;

import com.tradejournal.backend.domain.Segment;

/**
 * Trading symbol metadata fetched from the external NSE India master feeds.
 */
public record SymbolInfoResponse(
        String symbol,
        String name,
        Segment segment,
        String series,
        String isin,
        Integer marketLot,
        String source
) {
}

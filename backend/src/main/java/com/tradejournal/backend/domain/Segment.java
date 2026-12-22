package com.tradejournal.backend.domain;

import com.fasterxml.jackson.annotation.JsonCreator;

/**
 * Market segment for a logged trade.
 */
public enum Segment {
    EQUITY,
    FNO;

    @JsonCreator
    public static Segment fromValue(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Segment must not be blank. Allowed values: FNO, EQUITY.");
        }
        String normalized = raw.trim().toUpperCase();
        return switch (normalized) {
            case "FNO", "F&O", "FO" -> FNO;
            case "EQUITY", "EQ" -> EQUITY;
            default -> throw new IllegalArgumentException(
                    "Invalid segment '" + raw + "'. Allowed values: FNO, EQUITY.");
        };
    }
}

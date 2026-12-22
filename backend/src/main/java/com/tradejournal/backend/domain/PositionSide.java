package com.tradejournal.backend.domain;

import com.fasterxml.jackson.annotation.JsonCreator;

/**
 * Directional side of a trade position.
 */
public enum PositionSide {
    LONG,
    SHORT;

    @JsonCreator
    public static PositionSide fromValue(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Position side must not be blank. Allowed values: LONG, SHORT.");
        }
        String normalized = raw.trim().toUpperCase();
        return switch (normalized) {
            case "LONG" -> LONG;
            case "SHORT" -> SHORT;
            default -> throw new IllegalArgumentException(
                    "Invalid position_side '" + raw + "'. Allowed values: LONG, SHORT.");
        };
    }
}

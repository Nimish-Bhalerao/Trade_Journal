package com.tradejournal.backend.exception;

/**
 * Thrown when a trade request violates business or cross-field rules.
 */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}

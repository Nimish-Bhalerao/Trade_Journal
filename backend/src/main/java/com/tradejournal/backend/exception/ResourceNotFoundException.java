package com.tradejournal.backend.exception;

/**
 * Thrown when a requested trade or symbol cannot be found.
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}

package com.tradejournal.backend.exception;

/**
 * Thrown when fetching or parsing data from the external NSE API fails.
 */
public class ExternalApiException extends RuntimeException {
    public ExternalApiException(String message, Throwable cause) {
        super(message, cause);
    }
}

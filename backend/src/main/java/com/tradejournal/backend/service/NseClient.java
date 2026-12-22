package com.tradejournal.backend.service;

/**
 * Gateway for retrieving raw CSV master feeds from NSE India.
 */
public interface NseClient {

    /**
     * Fetches the raw CSV text payload from the specified NSE URL.
     */
    String fetchCsv(String url);
}

package com.tradejournal.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for NSE India symbol lookup and caching.
 */
@ConfigurationProperties(prefix = "app.nse")
public record NseProperties(
        String equityCsvUrl,
        String foCsvUrl,
        long cacheTtlMinutes,
        boolean validateSymbolOnTrade,
        int connectTimeoutSeconds,
        int readTimeoutSeconds
) {
    public NseProperties {
        if (equityCsvUrl == null || equityCsvUrl.isBlank()) {
            equityCsvUrl = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv";
        }
        if (foCsvUrl == null || foCsvUrl.isBlank()) {
            foCsvUrl = "https://nsearchives.nseindia.com/content/fo/fo_mktlots.csv";
        }
        if (cacheTtlMinutes <= 0) {
            cacheTtlMinutes = 60;
        }
        if (connectTimeoutSeconds <= 0) {
            connectTimeoutSeconds = 10;
        }
        if (readTimeoutSeconds <= 0) {
            readTimeoutSeconds = 15;
        }
    }
}

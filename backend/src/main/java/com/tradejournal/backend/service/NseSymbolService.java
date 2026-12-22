package com.tradejournal.backend.service;

import com.tradejournal.backend.config.NseProperties;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.dto.SymbolInfoResponse;
import com.tradejournal.backend.exception.ExternalApiException;
import com.tradejournal.backend.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Fetches, parses, caches, and searches NSE Equity and F&O symbols from NSE master feeds.
 */
@Service
public class NseSymbolService {

    private static final Logger log = LoggerFactory.getLogger(NseSymbolService.class);
    private static final String EQUITY_SOURCE = "NSE_EQUITY_MASTER";
    private static final String FO_SOURCE = "NSE_FO_MASTER";

    private final NseClient nseClient;
    private final NseProperties properties;
    private final Object refreshLock = new Object();

    private volatile SymbolCatalog cachedCatalog;

    public NseSymbolService(NseClient nseClient, NseProperties properties) {
        this.nseClient = nseClient;
        this.properties = properties;
    }

    /**
     * Searches NSE symbols by partial symbol or company/underlying name.
     */
    public List<SymbolInfoResponse> searchSymbols(String query, Segment segment, int limit) {
        int effectiveLimit = Math.max(1, Math.min(limit, 100));
        SymbolCatalog catalog = getOrLoadCatalog();
        String normalizedQuery = query == null ? "" : query.trim().toUpperCase(Locale.ROOT);

        List<SymbolInfoResponse> candidates = candidatesForSegment(catalog, segment);
        if (normalizedQuery.isEmpty()) {
            return candidates.stream()
                    .sorted(Comparator.comparing(SymbolInfoResponse::symbol)
                            .thenComparing(SymbolInfoResponse::segment))
                    .limit(effectiveLimit)
                    .toList();
        }

        return candidates.stream()
                .filter(item -> item.symbol().contains(normalizedQuery)
                        || item.name().toUpperCase(Locale.ROOT).contains(normalizedQuery))
                .sorted(Comparator
                        .comparingInt((SymbolInfoResponse item) -> matchRank(item, normalizedQuery))
                        .thenComparing(SymbolInfoResponse::symbol)
                        .thenComparing(SymbolInfoResponse::segment))
                .limit(effectiveLimit)
                .toList();
    }

    /**
     * Retrieves exact symbol metadata from NSE Equity and/or F&O master data.
     */
    public SymbolInfoResponse getSymbol(String symbol, Segment segment) {
        if (symbol == null || symbol.isBlank()) {
            throw new ResourceNotFoundException("Symbol must not be blank.");
        }
        String normalized = symbol.trim().toUpperCase(Locale.ROOT);
        SymbolCatalog catalog = getOrLoadCatalog();

        if (segment == Segment.EQUITY) {
            SymbolInfoResponse found = catalog.equityBySymbol().get(normalized);
            if (found != null) {
                return found;
            }
        } else if (segment == Segment.FNO) {
            SymbolInfoResponse found = catalog.foBySymbol().get(normalized);
            if (found != null) {
                return found;
            }
        } else {
            SymbolInfoResponse equity = catalog.equityBySymbol().get(normalized);
            if (equity != null) {
                return equity;
            }
            SymbolInfoResponse fo = catalog.foBySymbol().get(normalized);
            if (fo != null) {
                return fo;
            }
        }

        throw new ResourceNotFoundException(
                "Symbol '" + normalized + "' not found in NSE " + (segment != null ? segment : "Equity/F&O") + " master."
        );
    }

    /**
     * Checks whether a symbol exists in NSE Equity master or matches a known NSE F&O underlying/contract.
     */
    public boolean isValidSymbol(String symbol, Segment segment) {
        if (symbol == null || symbol.isBlank()) {
            return false;
        }
        String normalized = symbol.trim().toUpperCase(Locale.ROOT);
        SymbolCatalog catalog = getOrLoadCatalog();

        if (segment == Segment.EQUITY) {
            return catalog.equityBySymbol().containsKey(normalized);
        }
        if (segment == Segment.FNO) {
            if (catalog.foBySymbol().containsKey(normalized)) {
                return true;
            }
            // Allow derivative contract notations (e.g. NIFTY26DEC24500CE) whose underlying exists in NSE F&O
            return catalog.foBySymbol().keySet().stream()
                    .anyMatch(underlying -> normalized.startsWith(underlying)
                            && normalized.length() > underlying.length()
                            && Character.isDigit(normalized.charAt(underlying.length())));
        }
        return catalog.equityBySymbol().containsKey(normalized)
                || catalog.foBySymbol().containsKey(normalized);
    }

    /**
     * Forces a fresh download from NSE India feeds and updates the in-memory cache.
     */
    public Map<String, Object> refreshCatalog() {
        synchronized (refreshLock) {
            SymbolCatalog reloaded = loadFromNse();
            this.cachedCatalog = reloaded;
            Map<String, Object> stats = new LinkedHashMap<>();
            stats.put("equity_symbols_count", reloaded.equitySymbols().size());
            stats.put("fno_symbols_count", reloaded.foSymbols().size());
            stats.put("refreshed_at", reloaded.loadedAt());
            stats.put("expires_at", reloaded.expiresAt());
            return stats;
        }
    }

    private SymbolCatalog getOrLoadCatalog() {
        SymbolCatalog current = this.cachedCatalog;
        if (current != null && Instant.now().isBefore(current.expiresAt())) {
            return current;
        }
        synchronized (refreshLock) {
            current = this.cachedCatalog;
            if (current != null && Instant.now().isBefore(current.expiresAt())) {
                return current;
            }
            try {
                SymbolCatalog fresh = loadFromNse();
                this.cachedCatalog = fresh;
                return fresh;
            } catch (ExternalApiException ex) {
                if (current != null) {
                    log.warn("NSE refresh failed; serving stale cached symbol catalog: {}", ex.getMessage());
                    return current;
                }
                throw ex;
            }
        }
    }

    private SymbolCatalog loadFromNse() {
        String equityCsv = nseClient.fetchCsv(properties.equityCsvUrl());
        String foCsv = nseClient.fetchCsv(properties.foCsvUrl());

        List<SymbolInfoResponse> equityList = parseEquityCsv(equityCsv);
        List<SymbolInfoResponse> foList = parseFoCsv(foCsv);

        Map<String, SymbolInfoResponse> equityMap = new LinkedHashMap<>();
        for (SymbolInfoResponse item : equityList) {
            equityMap.putIfAbsent(item.symbol(), item);
        }
        Map<String, SymbolInfoResponse> foMap = new LinkedHashMap<>();
        for (SymbolInfoResponse item : foList) {
            foMap.putIfAbsent(item.symbol(), item);
        }

        Instant now = Instant.now();
        Instant expires = now.plus(properties.cacheTtlMinutes(), ChronoUnit.MINUTES);
        return new SymbolCatalog(equityList, foList, equityMap, foMap, now, expires);
    }

    static List<SymbolInfoResponse> parseEquityCsv(String csv) {
        List<SymbolInfoResponse> result = new ArrayList<>();
        String[] lines = csv.split("\\r?\\n");
        for (String line : lines) {
            if (line.isBlank()) {
                continue;
            }
            List<String> cols = parseCsvLine(line);
            if (cols.size() < 2) {
                continue;
            }
            String symbol = cols.get(0).trim().toUpperCase(Locale.ROOT);
            if (symbol.isEmpty() || "SYMBOL".equals(symbol)) {
                continue;
            }
            String name = cols.get(1).trim();
            String series = cols.size() > 2 ? blankToNull(cols.get(2)) : null;
            Integer marketLot = cols.size() > 5 ? parseIntegerOrNull(cols.get(5)) : null;
            String isin = cols.size() > 6 ? blankToNull(cols.get(6)) : null;
            result.add(new SymbolInfoResponse(symbol, name, Segment.EQUITY, series, isin, marketLot, EQUITY_SOURCE));
        }
        return result;
    }

    static List<SymbolInfoResponse> parseFoCsv(String csv) {
        List<SymbolInfoResponse> result = new ArrayList<>();
        String[] lines = csv.split("\\r?\\n");
        for (String line : lines) {
            if (line.isBlank()) {
                continue;
            }
            List<String> cols = parseCsvLine(line);
            if (cols.size() < 2) {
                continue;
            }
            String underlying = cols.get(0).trim();
            String symbol = cols.get(1).trim().toUpperCase(Locale.ROOT);
            if (symbol.isEmpty()
                    || "SYMBOL".equals(symbol)
                    || underlying.toUpperCase(Locale.ROOT).startsWith("UNDERLYING")
                    || underlying.toUpperCase(Locale.ROOT).startsWith("DERIVATIVES ON INDIVIDUAL")) {
                continue;
            }
            Integer marketLot = null;
            for (int i = 2; i < cols.size(); i++) {
                marketLot = parseIntegerOrNull(cols.get(i));
                if (marketLot != null) {
                    break;
                }
            }
            result.add(new SymbolInfoResponse(symbol, underlying, Segment.FNO, "FO", null, marketLot, FO_SOURCE));
        }
        return result;
    }

    private static List<String> parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch == ',' && !inQuotes) {
                fields.add(current.toString().trim());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        fields.add(current.toString().trim());
        return fields;
    }

    private static Integer parseIntegerOrNull(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Integer.valueOf(raw.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String blankToNull(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim();
    }

    private static List<SymbolInfoResponse> candidatesForSegment(SymbolCatalog catalog, Segment segment) {
        if (segment == Segment.EQUITY) {
            return catalog.equitySymbols();
        }
        if (segment == Segment.FNO) {
            return catalog.foSymbols();
        }
        List<SymbolInfoResponse> combined = new ArrayList<>(
                catalog.equitySymbols().size() + catalog.foSymbols().size());
        combined.addAll(catalog.equitySymbols());
        combined.addAll(catalog.foSymbols());
        return combined;
    }

    private static int matchRank(SymbolInfoResponse item, String query) {
        String sym = item.symbol();
        if (sym.equals(query)) {
            return 0;
        }
        if (sym.startsWith(query)) {
            return 1;
        }
        if (sym.contains(query)) {
            return 2;
        }
        return 3;
    }

    private record SymbolCatalog(
            List<SymbolInfoResponse> equitySymbols,
            List<SymbolInfoResponse> foSymbols,
            Map<String, SymbolInfoResponse> equityBySymbol,
            Map<String, SymbolInfoResponse> foBySymbol,
            Instant loadedAt,
            Instant expiresAt
    ) {
    }
}

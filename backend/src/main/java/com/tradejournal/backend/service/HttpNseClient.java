package com.tradejournal.backend.service;

import com.tradejournal.backend.exception.ExternalApiException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * HTTP implementation of {@link NseClient} backed by Spring {@link RestClient}.
 */
@Component
public class HttpNseClient implements NseClient {

    private final RestClient restClient;

    public HttpNseClient(RestClient nseRestClient) {
        this.restClient = nseRestClient;
    }

    @Override
    public String fetchCsv(String url) {
        try {
            String body = restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(String.class);
            if (body == null || body.isBlank()) {
                throw new ExternalApiException("Received empty response from NSE API: " + url, null);
            }
            return body;
        } catch (RestClientException ex) {
            throw new ExternalApiException("Failed to fetch symbol master from NSE API: " + url, ex);
        }
    }
}

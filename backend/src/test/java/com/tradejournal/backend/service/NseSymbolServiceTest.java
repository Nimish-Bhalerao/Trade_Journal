package com.tradejournal.backend.service;

import com.tradejournal.backend.config.NseProperties;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.dto.SymbolInfoResponse;
import com.tradejournal.backend.exception.ExternalApiException;
import com.tradejournal.backend.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NseSymbolServiceTest {

    private static final String SAMPLE_EQUITY_CSV = """
            SYMBOL,NAME OF COMPANY, SERIES, DATE OF LISTING, PAID UP VALUE, MARKET LOT, ISIN NUMBER, FACE VALUE
            RELIANCE,"Reliance Industries Limited, India",EQ,29-NOV-1995,10,1,INE002A01018,10
            TCS,Tata Consultancy Services Limited,EQ,25-AUG-2004,1,1,INE467B01029,1
            INFY,Infosys Limited,EQ,08-FEB-1995,5,1,INE009A01021,5
            """;

    private static final String SAMPLE_FO_CSV = """
            UNDERLYING                          ,SYMBOL    ,DEC-26     ,JAN-27
            NIFTY BANK                          ,BANKNIFTY ,30         ,30
            NIFTY 50                            ,NIFTY     ,65         ,65
            Derivatives on Individual Securities,Symbol    ,DEC-26     ,JAN-27
            RELIANCE INDUSTRIES LTD             ,RELIANCE  ,250        ,250
            """;

    private static NseProperties defaultProps() {
        return new NseProperties(
                "https://example.test/EQUITY_L.csv",
                "https://example.test/fo_mktlots.csv",
                60,
                false,
                5,
                5
        );
    }

    @Test
    void parsesSearchAndValidatesEquityAndFoSymbolsWithCaching() {
        AtomicInteger fetchCount = new AtomicInteger();
        NseClient stubClient = url -> {
            fetchCount.incrementAndGet();
            return url.contains("EQUITY") ? SAMPLE_EQUITY_CSV : SAMPLE_FO_CSV;
        };

        NseSymbolService service = new NseSymbolService(stubClient, defaultProps());

        List<SymbolInfoResponse> matches = service.searchSymbols("REL", null, 10);
        assertThat(matches).hasSize(2);
        assertThat(matches).extracting(SymbolInfoResponse::symbol).containsOnly("RELIANCE");
        assertThat(matches).extracting(SymbolInfoResponse::segment)
                .containsExactly(Segment.EQUITY, Segment.FNO);
        assertThat(matches.get(0).name()).contains("Reliance Industries");

        SymbolInfoResponse nifty = service.getSymbol("nifty", Segment.FNO);
        assertThat(nifty.symbol()).isEqualTo("NIFTY");
        assertThat(nifty.marketLot()).isEqualTo(65);
        assertThat(nifty.segment()).isEqualTo(Segment.FNO);

        assertThat(service.isValidSymbol("TCS", Segment.EQUITY)).isTrue();
        assertThat(service.isValidSymbol("NIFTY26DEC24500CE", Segment.FNO)).isTrue();
        assertThat(service.isValidSymbol("UNKNOWNXYZ", Segment.EQUITY)).isFalse();

        // Both CSVs fetched once and served from cache afterwards
        assertThat(fetchCount.get()).isEqualTo(2);

        service.refreshCatalog();
        assertThat(fetchCount.get()).isEqualTo(4);
    }

    @Test
    void throwsWhenSymbolNotFoundOrInitialFetchFails() {
        NseClient failingClient = url -> {
            throw new ExternalApiException("NSE unreachable", null);
        };
        NseSymbolService failingService = new NseSymbolService(failingClient, defaultProps());

        assertThatThrownBy(() -> failingService.searchSymbols("TCS", Segment.EQUITY, 10))
                .isInstanceOf(ExternalApiException.class);

        NseClient workingClient = url -> url.contains("EQUITY") ? SAMPLE_EQUITY_CSV : SAMPLE_FO_CSV;
        NseSymbolService service = new NseSymbolService(workingClient, defaultProps());

        assertThatThrownBy(() -> service.getSymbol("NOPE", Segment.EQUITY))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}

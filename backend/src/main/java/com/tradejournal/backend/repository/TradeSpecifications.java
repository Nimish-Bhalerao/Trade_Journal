package com.tradejournal.backend.repository;

import com.tradejournal.backend.domain.PositionSide;
import com.tradejournal.backend.domain.Segment;
import com.tradejournal.backend.domain.Trade;
import com.tradejournal.backend.domain.TradeStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Reusable JPA {@link Specification} builders for filtering trades.
 */
public final class TradeSpecifications {

    private TradeSpecifications() {
    }

    public static Specification<Trade> withFilters(
            String symbol,
            Segment segment,
            PositionSide positionSide,
            TradeStatus status,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (symbol != null && !symbol.isBlank()) {
                String pattern = "%" + symbol.trim().toUpperCase() + "%";
                predicates.add(cb.like(cb.upper(root.get("symbol")), pattern));
            }
            if (segment != null) {
                predicates.add(cb.equal(root.get("segment"), segment));
            }
            if (positionSide != null) {
                predicates.add(cb.equal(root.get("positionSide"), positionSide));
            }
            if (status == TradeStatus.OPEN) {
                predicates.add(cb.or(
                        cb.isNull(root.get("exitDatetime")),
                        cb.isNull(root.get("exitPrice"))
                ));
            } else if (status == TradeStatus.CLOSED) {
                predicates.add(cb.and(
                        cb.isNotNull(root.get("exitDatetime")),
                        cb.isNotNull(root.get("exitPrice"))
                ));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("tradeDate"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("tradeDate"), toDate));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}

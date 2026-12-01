package com.inventory.inventory_management.crm;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Customer segmentation with RFM + K-Means.
 *
 * RFM = Recency (days since last order), Frequency (number of orders), Monetary (total spend).
 * The three values are scaled and grouped into 4 clusters with K-Means. Each cluster is then
 * named by its centre: best customers = VIP, longest since last order = At Risk, and the
 * remaining two = Loyal / Occasional. Computed live from the database on every request.
 */
@Service
public class CrmService {

    static final String VIP = "VIP";
    static final String LOYAL = "Loyal";
    static final String OCCASIONAL = "Occasional";
    static final String AT_RISK = "At Risk";

    private static final int K = 4;
    private static final int NO_ORDER_RECENCY_DAYS = 400;

    private static final Map<String, String> DESCRIPTIONS = Map.of(
            VIP, "Order often and spend the most. Keep them happy.",
            LOYAL, "Regular customers with steady orders.",
            OCCASIONAL, "Order now and then, with smaller baskets.",
            AT_RISK, "Have not ordered for a while. Worth a follow-up.");

    private static final String SQL = """
            SELECT c.id, c.name, c.delivery_address,
                   max(o.order_date) AS last_order,
                   count(DISTINCT o.id) AS orders,
                   coalesce(sum(ol.ordered_qty * p.price), 0) AS revenue
            FROM customers c
            LEFT JOIN customer_orders o ON o.customer_id = c.id AND o.status <> 'CANCELLED'
            LEFT JOIN order_lines ol ON ol.order_id = o.id
            LEFT JOIN products p ON p.id = ol.product_id
            GROUP BY c.id, c.name, c.delivery_address
            """;

    @PersistenceContext
    private EntityManager em;

    private record Row(long id, String name, String address, LocalDate lastOrder, long orders, BigDecimal revenue) {
    }

    @Transactional(readOnly = true)
    public CrmSegmentationDto segments() {
        LocalDate today = LocalDate.now();
        List<Row> rows = new ArrayList<>();
        for (Object r : em.createNativeQuery(SQL).getResultList()) {
            Object[] a = (Object[]) r;
            rows.add(new Row(((Number) a[0]).longValue(), (String) a[1], (String) a[2], toDate(a[3]),
                    ((Number) a[4]).longValue(), toDecimal(a[5])));
        }
        if (rows.isEmpty()) {
            return new CrmSegmentationDto(today, "RFM + K-Means", 0, List.of(), List.of());
        }
        return CrmSegmentation.build(rows.stream()
                .map(row -> new CrmSegmentation.Input(row.id(), row.name(), row.address(), row.lastOrder(),
                        row.lastOrder() == null ? NO_ORDER_RECENCY_DAYS
                                : ChronoUnit.DAYS.between(row.lastOrder(), today),
                        row.orders(), row.revenue()))
                .toList(), today, K);
    }

    private static LocalDate toDate(Object o) {
        if (o == null) {
            return null;
        }
        if (o instanceof LocalDate d) {
            return d;
        }
        if (o instanceof java.sql.Date d) {
            return d.toLocalDate();
        }
        return LocalDate.parse(o.toString().substring(0, 10));
    }

    private static BigDecimal toDecimal(Object o) {
        if (o == null) {
            return BigDecimal.ZERO;
        }
        return o instanceof BigDecimal b ? b : new BigDecimal(o.toString());
    }

    /** The pure calculation, kept apart from the database so it is easy to test. */
    static final class CrmSegmentation {

        record Input(long id, String name, String address, LocalDate lastOrder, long recencyDays,
                     long orders, BigDecimal revenue) {
        }

        static CrmSegmentationDto build(List<Input> in, LocalDate today, int k) {
            int n = in.size();
            double[][] x = new double[n][3];
            for (int i = 0; i < n; i++) {
                Input c = in.get(i);
                x[i][0] = c.recencyDays();
                x[i][1] = c.orders();
                x[i][2] = c.revenue().doubleValue();
            }
            standardize(x);
            KMeans km = KMeans.fit(x, k, 10, 100, 42L);
            String[] names = nameClusters(km.centroids);

            List<CustomerSegmentDto> customers = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                Input c = in.get(i);
                String[] place = place(c.address());
                customers.add(new CustomerSegmentDto(c.id(), c.name(), place[0], place[1], c.lastOrder(),
                        c.recencyDays(), c.orders(), c.revenue().setScale(2, RoundingMode.HALF_UP),
                        names[km.labels[i]]));
            }
            customers.sort(Comparator.comparing(CustomerSegmentDto::monetary).reversed());

            BigDecimal total = customers.stream().map(CustomerSegmentDto::monetary)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Map<String, List<CustomerSegmentDto>> bySegment = new LinkedHashMap<>();
            for (String s : List.of(VIP, LOYAL, OCCASIONAL, AT_RISK)) {
                bySegment.put(s, new ArrayList<>());
            }
            for (CustomerSegmentDto c : customers) {
                bySegment.get(c.segment()).add(c);
            }
            List<SegmentSummaryDto> summaries = new ArrayList<>();
            for (Map.Entry<String, List<CustomerSegmentDto>> e : bySegment.entrySet()) {
                List<CustomerSegmentDto> list = e.getValue();
                if (list.isEmpty()) {
                    continue;
                }
                BigDecimal revenue = list.stream().map(CustomerSegmentDto::monetary)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                summaries.add(new SegmentSummaryDto(e.getKey(), DESCRIPTIONS.get(e.getKey()), list.size(),
                        round1(list.stream().mapToLong(CustomerSegmentDto::recencyDays).average().orElse(0)),
                        round1(list.stream().mapToLong(CustomerSegmentDto::frequency).average().orElse(0)),
                        revenue.divide(BigDecimal.valueOf(list.size()), 2, RoundingMode.HALF_UP),
                        revenue,
                        total.signum() == 0 ? 0 : round1(revenue.doubleValue() * 100 / total.doubleValue())));
            }
            return new CrmSegmentationDto(today, "RFM + K-Means", km.centroids.length, summaries, customers);
        }

        /** Highest score = VIP, longest since last order = At Risk, the other two by score. */
        static String[] nameClusters(double[][] c) {
            int k = c.length;
            String[] names = new String[k];
            List<Integer> idx = new ArrayList<>();
            for (int j = 0; j < k; j++) {
                idx.add(j);
            }
            idx.sort(Comparator.comparingDouble((Integer j) -> -c[j][0] + c[j][1] + c[j][2]).reversed());
            names[idx.remove(0)] = VIP;
            if (!idx.isEmpty() && k >= 4) {
                Integer risk = idx.stream().max(Comparator.comparingDouble(j -> c[j][0])).get();
                names[risk] = AT_RISK;
                idx.remove(risk);
            }
            String[] rest = {LOYAL, OCCASIONAL, AT_RISK};
            for (int i = 0; i < idx.size(); i++) {
                names[idx.get(i)] = rest[Math.min(i, rest.length - 1)];
            }
            return names;
        }

        /** Scale every column to mean 0 and standard deviation 1 so no feature dominates. */
        private static void standardize(double[][] x) {
            int n = x.length;
            for (int d = 0; d < x[0].length; d++) {
                double mean = 0;
                for (double[] row : x) {
                    mean += row[d];
                }
                mean /= n;
                double var = 0;
                for (double[] row : x) {
                    var += (row[d] - mean) * (row[d] - mean);
                }
                double sd = Math.sqrt(var / n);
                for (double[] row : x) {
                    row[d] = sd == 0 ? 0 : (row[d] - mean) / sd;
                }
            }
        }

        /** "12 High Street, London, United Kingdom" -> [London, United Kingdom]. */
        private static String[] place(String address) {
            if (address == null) {
                return new String[] {null, null};
            }
            String[] parts = address.split(",");
            if (parts.length >= 3) {
                return new String[] {parts[parts.length - 2].trim(), parts[parts.length - 1].trim()};
            }
            return new String[] {parts[parts.length - 1].trim(), null};
        }

        private static double round1(double v) {
            return Math.round(v * 10) / 10.0;
        }
    }
}

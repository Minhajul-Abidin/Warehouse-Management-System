package com.inventory.inventory_management.outbound.entity;

import com.inventory.inventory_management.user.entity.User;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

/**
 * Giden sevkiyat. Tedarikci teslimatlariyla karismasin diye 'dispatch' adi verildi.
 * Tablo: dispatches
 */
@Entity
@Table(name = "dispatches")
public class Dispatch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private CustomerOrder order;

    @Column(name = "carrier")
    private String carrier;

    @Column(name = "tracking_number")
    private String trackingNumber;

    @Column(name = "dispatched_at", nullable = false)
    private OffsetDateTime dispatchedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dispatched_by")
    private User dispatchedBy;

    @PrePersist
    void prePersist() {
        if (dispatchedAt == null) {
            dispatchedAt = OffsetDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public CustomerOrder getOrder() {
        return order;
    }

    public void setOrder(CustomerOrder order) {
        this.order = order;
    }

    public String getCarrier() {
        return carrier;
    }

    public void setCarrier(String carrier) {
        this.carrier = carrier;
    }

    public String getTrackingNumber() {
        return trackingNumber;
    }

    public void setTrackingNumber(String trackingNumber) {
        this.trackingNumber = trackingNumber;
    }

    public OffsetDateTime getDispatchedAt() {
        return dispatchedAt;
    }

    public void setDispatchedAt(OffsetDateTime dispatchedAt) {
        this.dispatchedAt = dispatchedAt;
    }

    public User getDispatchedBy() {
        return dispatchedBy;
    }

    public void setDispatchedBy(User dispatchedBy) {
        this.dispatchedBy = dispatchedBy;
    }
}

package com.inventory.inventory_management.outbound.entity;

import com.inventory.inventory_management.user.entity.User;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

/**
 * Paketleme kaydi (siparis basina en fazla bir tane).
 * Tablo: packings
 */
@Entity
@Table(name = "packings")
public class Packing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private CustomerOrder order;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private PackingStatus status = PackingStatus.PENDING;

    @Column(name = "package_count", nullable = false)
    private int packageCount = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "packed_by")
    private User packedBy;

    @Column(name = "packed_at")
    private OffsetDateTime packedAt;

    public Long getId() {
        return id;
    }

    public CustomerOrder getOrder() {
        return order;
    }

    public void setOrder(CustomerOrder order) {
        this.order = order;
    }

    public PackingStatus getStatus() {
        return status;
    }

    public void setStatus(PackingStatus status) {
        this.status = status;
    }

    public int getPackageCount() {
        return packageCount;
    }

    public void setPackageCount(int packageCount) {
        this.packageCount = packageCount;
    }

    public User getPackedBy() {
        return packedBy;
    }

    public void setPackedBy(User packedBy) {
        this.packedBy = packedBy;
    }

    public OffsetDateTime getPackedAt() {
        return packedAt;
    }

    public void setPackedAt(OffsetDateTime packedAt) {
        this.packedAt = packedAt;
    }
}

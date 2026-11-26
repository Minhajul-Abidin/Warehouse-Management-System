package com.inventory.inventory_management.inventory.entity;

import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.warehouse.entity.Bin;
import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Urun + raf basina tek satir. (product_id, bin_id) unique.
 * Stok asla dogrudan degil, her zaman bir StockMovement ile birlikte guncellenir.
 * Tablo: stock
 */
@Entity
@Table(name = "stock")
public class Stock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bin_id", nullable = false)
    private Bin bin;

    @Column(name = "on_hand", nullable = false, precision = 12, scale = 3)
    private BigDecimal onHand = BigDecimal.ZERO;

    @Column(name = "reserved", nullable = false, precision = 12, scale = 3)
    private BigDecimal reserved = BigDecimal.ZERO;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    public Long getId() {
        return id;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public Bin getBin() {
        return bin;
    }

    public void setBin(Bin bin) {
        this.bin = bin;
    }

    public BigDecimal getOnHand() {
        return onHand;
    }

    public void setOnHand(BigDecimal onHand) {
        this.onHand = onHand;
    }

    public BigDecimal getReserved() {
        return reserved;
    }

    public void setReserved(BigDecimal reserved) {
        this.reserved = reserved;
    }

    public Long getVersion() {
        return version;
    }
}

-- =====================================================================
-- Warehouse Management System - Database Schema (Supabase / PostgreSQL)
-- Supabase > SQL Editor'da tek seferde calistirin.
-- 18 tablo: Master data, Inbound, Inventory, Outbound
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- MASTER DATA
-- ---------------------------------------------------------------------

CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name           VARCHAR(100) NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    role           VARCHAR(20)  NOT NULL DEFAULT 'OPERATOR'
                   CHECK (role IN ('ADMIN', 'MANAGER', 'OPERATOR')),
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE suppliers (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    contact_name  VARCHAR(100),
    email         VARCHAR(255),
    phone         VARCHAR(30)
);

CREATE TABLE customers (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    contact           VARCHAR(150),
    delivery_address  TEXT
);

CREATE TABLE products (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku            VARCHAR(50)   NOT NULL UNIQUE,
    name           VARCHAR(150)  NOT NULL,
    unit           VARCHAR(20)   NOT NULL DEFAULT 'PCS',
    reorder_level  NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    active         BOOLEAN       NOT NULL DEFAULT TRUE,
    category       VARCHAR(100),
    price          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    cost_price     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0)
);

CREATE TABLE zones (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  VARCHAR(100) NOT NULL UNIQUE,
    type  VARCHAR(30)  NOT NULL
          CHECK (type IN ('RECEIVING', 'STORAGE', 'COLD', 'PICKING', 'PACKING', 'SHIPPING'))
);

CREATE TABLE bins (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code     VARCHAR(30) NOT NULL UNIQUE,          -- ornek: A-03-02
    zone_id  BIGINT      NOT NULL REFERENCES zones(id),
    aisle    VARCHAR(10),
    rack     VARCHAR(10),
    shelf    VARCHAR(10)
);

-- ---------------------------------------------------------------------
-- INBOUND
-- ---------------------------------------------------------------------

CREATE TABLE purchase_orders (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    po_number      VARCHAR(30) NOT NULL UNIQUE,
    supplier_id    BIGINT      NOT NULL REFERENCES suppliers(id),
    status         VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                   CHECK (status IN ('DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')),
    order_date     DATE        NOT NULL DEFAULT CURRENT_DATE,
    expected_date  DATE,
    created_by     BIGINT      REFERENCES users(id)
);

CREATE TABLE po_lines (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    purchase_order_id  BIGINT        NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id         BIGINT        NOT NULL REFERENCES products(id),
    ordered_qty        NUMERIC(12,3) NOT NULL CHECK (ordered_qty > 0),
    UNIQUE (purchase_order_id, product_id)
);

-- Bir PO'ya birden fazla receipt gelebilir (parcali teslimat)
CREATE TABLE receipts (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    purchase_order_id  BIGINT      NOT NULL REFERENCES purchase_orders(id),
    received_by        BIGINT      REFERENCES users(id),
    received_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE receipt_lines (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    receipt_id    BIGINT        NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
    product_id    BIGINT        NOT NULL REFERENCES products(id),
    bin_id        BIGINT        REFERENCES bins(id),      -- putaway yapilan raf
    accepted_qty  NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (accepted_qty >= 0),
    rejected_qty  NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (rejected_qty >= 0),
    expiry_date   DATE
);

-- ---------------------------------------------------------------------
-- INVENTORY
-- ---------------------------------------------------------------------

-- Urun + raf basina tek satir
CREATE TABLE stock (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id  BIGINT        NOT NULL REFERENCES products(id),
    bin_id      BIGINT        NOT NULL REFERENCES bins(id),
    on_hand     NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
    reserved    NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    version     BIGINT        NOT NULL DEFAULT 0,          -- JPA @Version (optimistic locking)
    UNIQUE (product_id, bin_id),
    CHECK (reserved <= on_hand)
);

-- Stoktaki her degisiklik buraya bir satir yazar
CREATE TABLE stock_movements (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id      BIGINT        NOT NULL REFERENCES products(id),
    bin_id          BIGINT        NOT NULL REFERENCES bins(id),
    type            VARCHAR(20)   NOT NULL
                    CHECK (type IN ('RECEIPT', 'PICK', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT')),
    quantity        NUMERIC(12,3) NOT NULL,                -- giris (+), cikis (-)
    reference_type  VARCHAR(30),                           -- ornek: RECEIPT, PICK_TASK
    reference_id    BIGINT,
    user_id         BIGINT        REFERENCES users(id),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- OUTBOUND
-- ---------------------------------------------------------------------

CREATE TABLE customer_orders (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_number  VARCHAR(30) NOT NULL UNIQUE,
    customer_id   BIGINT      NOT NULL REFERENCES customers(id),
    status        VARCHAR(20) NOT NULL DEFAULT 'NEW'
                  CHECK (status IN ('NEW', 'CONFIRMED', 'PICKING', 'PICKED', 'PACKED', 'DISPATCHED', 'CANCELLED')),
    order_date    DATE        NOT NULL DEFAULT CURRENT_DATE,
    created_by    BIGINT      REFERENCES users(id)
);

CREATE TABLE order_lines (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id     BIGINT        NOT NULL REFERENCES customer_orders(id) ON DELETE CASCADE,
    product_id   BIGINT        NOT NULL REFERENCES products(id),
    ordered_qty  NUMERIC(12,3) NOT NULL CHECK (ordered_qty > 0),
    UNIQUE (order_id, product_id)
);

-- Siparis onaylaninca tek bir pick task olusur
CREATE TABLE pick_tasks (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id     BIGINT      NOT NULL UNIQUE REFERENCES customer_orders(id),
    status       VARCHAR(20) NOT NULL DEFAULT 'OPEN'
                 CHECK (status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    assigned_to  BIGINT      REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

-- Her order line icin hangi raftan toplanacagi
CREATE TABLE pick_lines (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pick_task_id   BIGINT        NOT NULL REFERENCES pick_tasks(id) ON DELETE CASCADE,
    order_line_id  BIGINT        NOT NULL REFERENCES order_lines(id),
    bin_id         BIGINT        NOT NULL REFERENCES bins(id),
    requested_qty  NUMERIC(12,3) NOT NULL CHECK (requested_qty > 0),
    picked_qty     NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (picked_qty >= 0)
);

-- Siparis basina en fazla bir paketleme kaydi
CREATE TABLE packings (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id       BIGINT      NOT NULL UNIQUE REFERENCES customer_orders(id),
    status         VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                   CHECK (status IN ('PENDING', 'PACKED')),
    package_count  INTEGER     NOT NULL DEFAULT 0 CHECK (package_count >= 0),
    packed_by      BIGINT      REFERENCES users(id),
    packed_at      TIMESTAMPTZ
);

-- Giden sevkiyat (supplier teslimatlariyla karismasin diye "dispatch")
CREATE TABLE dispatches (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id         BIGINT      NOT NULL UNIQUE REFERENCES customer_orders(id),
    carrier          VARCHAR(100),
    tracking_number  VARCHAR(100),
    dispatched_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    dispatched_by    BIGINT      REFERENCES users(id)
);

-- ---------------------------------------------------------------------
-- INDEXES (foreign key'ler uzerinden sik sorgulanan alanlar)
-- ---------------------------------------------------------------------
CREATE INDEX idx_bins_zone            ON bins(zone_id);
CREATE INDEX idx_po_supplier          ON purchase_orders(supplier_id);
CREATE INDEX idx_receipts_po          ON receipts(purchase_order_id);
CREATE INDEX idx_receipt_lines_rcpt   ON receipt_lines(receipt_id);
CREATE INDEX idx_stock_bin            ON stock(bin_id);
CREATE INDEX idx_movements_product    ON stock_movements(product_id, created_at);
CREATE INDEX idx_movements_reference  ON stock_movements(reference_type, reference_id);
CREATE INDEX idx_orders_customer      ON customer_orders(customer_id);
CREATE INDEX idx_order_lines_order    ON order_lines(order_id);
CREATE INDEX idx_pick_lines_task      ON pick_lines(pick_task_id);

-- ---------------------------------------------------------------------
-- GUVENLIK: Supabase public semadaki tablolari REST API ile disariya acar.
-- RLS acik + policy yok = API'den erisim kapali.
-- Java backend 'postgres' kullanicisiyla baglandigi icin etkilenmez.
-- ---------------------------------------------------------------------
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones            ENABLE ROW LEVEL SECURITY;
ALTER TABLE bins             ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders  ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_lines         ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipt_lines    ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock            ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements  ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_orders  ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_lines      ENABLE ROW LEVEL SECURITY;
ALTER TABLE pick_tasks       ENABLE ROW LEVEL SECURITY;
ALTER TABLE pick_lines       ENABLE ROW LEVEL SECURITY;
ALTER TABLE packings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatches       ENABLE ROW LEVEL SECURITY;

COMMIT;

-- =====================================================================
-- Demo data for local development (loaded automatically by docker compose
-- on the FIRST start, right after schema.sql).
--   200 products, 25 suppliers, 60 customers, 150 bins, 20 purchase orders,
--   80 customer orders, plus login accounts (see bottom).
-- Demo only: passwords below are public, never use them anywhere real.
-- =====================================================================

-- ===== 01_master_data =====
-- 01: users, suppliers, customers, zones, bins, products (+ helper table seed_product_bin)
BEGIN;


-- 10 workers (lowest rank). Real password hashes are set at the end of this file.
INSERT INTO users (name, email, password_hash, role)
SELECT n, 'worker' || lpad(i::text, 2, '0') || '@wms.local', 'SEED-PLACEHOLDER-NOT-A-REAL-HASH', 'OPERATOR'
FROM unnest(ARRAY['Lukas Becker','Sophie Wagner','Jonas Schneider','Mia Hoffmann','Felix Koch',
                  'Hannah Richter','Leon Neumann','Laura Schwarz','Paul Zimmermann','Emma Krause'])
     WITH ORDINALITY AS t(n, i);

-- 25 suppliers
INSERT INTO suppliers (name, contact_name, email, phone)
SELECT p || ' ' || s,
       (ARRAY['Anna','Markus','Julia','Stefan','Petra'])[1 + i % 5] || ' ' ||
       (ARRAY['Weber','Fischer','Meyer','Schulz','Bauer'])[1 + (i / 5) % 5],
       'sales' || i || '@' || lower(replace(p, ' ', '')) || '-supply.example',
       '+49 6221 ' || (400000 + i * 3719)
FROM (SELECT i,
             (ARRAY['Rhein','Neckar','Alpen','Nordsee','Hansa'])[1 + i % 5] AS p,
             (ARRAY['Logistik GmbH','Handels AG','Großhandel','Industriebedarf','Trading GmbH'])[1 + (i / 5) % 5] AS s
      FROM generate_series(0, 24) i) x;

-- 60 customers
INSERT INTO customers (name, contact, delivery_address)
SELECT (ARRAY['Müller','Schmidt','Keller','Brandt','Vogel','Lang'])[1 + i % 6] || ' ' ||
       (ARRAY['Bau GmbH','Märkte KG','Gastro GmbH','Werkstätten','Handel e.K.',
              'Praxisbedarf','Elektro GmbH','Büroservice','Möbelhaus','Garten & Co.'])[1 + (i / 6) % 10],
       (ARRAY['Thomas','Sabine','Michael','Claudia','Daniel','Nicole'])[1 + i % 6] || ' ' ||
       (ARRAY['Braun','Wolf','Krüger','Lehmann','Peters','Herrmann'])[1 + (i / 6) % 6],
       (ARRAY['Hauptstraße','Bahnhofstraße','Gartenweg','Industrieallee','Marktplatz'])[1 + i % 5] || ' ' || (1 + i * 7 % 90) || ', ' ||
       (ARRAY['69115 Heidelberg','68159 Mannheim','67059 Ludwigshafen','76131 Karlsruhe',
              '70173 Stuttgart','60311 Frankfurt','64283 Darmstadt','74072 Heilbronn'])[1 + i % 8]
FROM generate_series(0, 59) i;

-- Zones
INSERT INTO zones (name, type) VALUES
  ('Receiving Dock','RECEIVING'), ('Storage A','STORAGE'), ('Storage B','STORAGE'),
  ('Cold Room','COLD'), ('Picking Area','PICKING'), ('Packing Area','PACKING'),
  ('Shipping Dock','SHIPPING')
ON CONFLICT (name) DO NOTHING;

-- 150 bins: Storage A 60, Storage B 50, Cold Room 20, Receiving 6, Picking 8, Shipping 6
INSERT INTO bins (code, zone_id, aisle, rack, shelf)
SELECT a || '-' || lpad(r::text,2,'0') || '-' || lpad(s::text,2,'0'),
       (SELECT id FROM zones WHERE name = z), a, lpad(r::text,2,'0'), lpad(s::text,2,'0')
FROM (
  SELECT 'Storage A' z, 'A' a, r, s FROM generate_series(1,6) r, generate_series(1,10) s
  UNION ALL SELECT 'Storage B','B', r, s FROM generate_series(1,5) r, generate_series(1,10) s
  UNION ALL SELECT 'Cold Room','C', r, s FROM generate_series(1,2) r, generate_series(1,10) s
  UNION ALL SELECT 'Receiving Dock','R', 1, s FROM generate_series(1,6) s
  UNION ALL SELECT 'Picking Area','P', r, s FROM generate_series(1,2) r, generate_series(1,4) s
  UNION ALL SELECT 'Shipping Dock','S', 1, s FROM generate_series(1,6) s
) b
ON CONFLICT (code) DO NOTHING;

-- 200 products. ~2% inactive (every 50th). Categories cycle through 12.
INSERT INTO products (sku, name, unit, reorder_level, active, category, price)
SELECT c.prefix || '-' || lpad(i::text, 5, '0'),
       adj.a || ' ' || c.nouns[rq.r + 1][1 + rq.q % 10],
       c.unit,
       10 + (i * 13) % 91,
       (i % 50 <> 0),
       c.cat,
       round((c.base * (0.5 + ((i * 37) % 100) / 50.0))::numeric, 2)
FROM generate_series(1, 200) i
CROSS JOIN LATERAL (SELECT (i - 1) % 12 AS r, (i - 1) / 12 AS q) rq
CROSS JOIN LATERAL (
  SELECT (ARRAY['Electronics','Office Supplies','Packaging','Tools & Hardware','Food & Beverage','Cleaning Supplies',
                'Safety Equipment','Furniture','Automotive','Garden','Toys','Textiles'])[rq.r + 1] AS cat,
         (ARRAY['ELC','OFF','PKG','TLS','FNB','CLN','SAF','FUR','AUT','GRD','TOY','TXT'])[rq.r + 1] AS prefix,
         (ARRAY['PCS','PCS','BOX','PCS','KG','L','PCS','PCS','PCS','PCS','PCS','PCS'])[rq.r + 1] AS unit,
         (ARRAY[45,6,8,18,5,7,14,95,22,12,15,11])[rq.r + 1] AS base,
         ARRAY[
           ARRAY['USB Cable','Wireless Mouse','Keyboard','Power Bank','HDMI Adapter','Webcam','Headset','Router','LED Monitor','Charger'],
           ARRAY['Ballpoint Pen','Notebook A4','Stapler','Folder','Marker Set','Sticky Notes','Desk Organizer','Paper Ream','Highlighter','Scissors'],
           ARRAY['Cardboard Box','Bubble Wrap','Packing Tape','Stretch Film','Shipping Label','Padded Envelope','Pallet Wrap','Foam Insert','Strapping Band','Corner Guard'],
           ARRAY['Hammer','Screwdriver Set','Cordless Drill','Wrench','Tape Measure','Pliers','Saw','Spirit Level','Socket Set','Utility Knife'],
           ARRAY['Mineral Water','Orange Juice','Coffee Beans','Pasta','Olive Oil','Chocolate Bar','Rice','Tomato Sauce','Oat Flakes','Sparkling Water'],
           ARRAY['Floor Cleaner','Hand Soap','Glass Cleaner','Trash Bags','Disinfectant','Sponge Pack','Mop Head','Dish Soap','Paper Towels','Microfiber Cloth'],
           ARRAY['Safety Gloves','Hard Hat','Safety Goggles','Ear Protection','Hi-Vis Vest','Safety Boots','Dust Mask','First Aid Kit','Knee Pads','Fire Blanket'],
           ARRAY['Office Chair','Desk','Shelf Unit','Filing Cabinet','Bookcase','Meeting Table','Stool','Locker','Whiteboard','Desk Lamp'],
           ARRAY['Engine Oil','Wiper Blades','Car Battery','Tire Inflator','Brake Cleaner','Floor Mats','Jumper Cables','Air Filter','Coolant','Spark Plugs'],
           ARRAY['Garden Hose','Plant Pot','Pruning Shears','Potting Soil','Watering Can','Rake','Garden Gloves','Sprinkler','Wheelbarrow','Fertilizer'],
           ARRAY['Building Blocks','Puzzle','Plush Bear','Board Game','RC Car','Doll House','Play Dough','Toy Train','Art Set','Yo-Yo'],
           ARRAY['Cotton Towel','Bed Sheet','Work Apron','Curtain','Tablecloth','Wool Blanket','Pillow Case','Cleaning Cloth','Cushion Cover','Duvet']
         ] AS nouns
) c
CROSS JOIN LATERAL (
  SELECT (ARRAY['Basic','Premium','Compact','Heavy-Duty','Eco','Pro','Classic','Deluxe','Standard'])[1 + (rq.q / 10) % 9] AS a
) adj;

-- Helper mapping (dropped at the end): which bin(s) hold each product
CREATE TABLE seed_product_bin (product_id BIGINT, bin_id BIGINT, is_primary BOOLEAN);

WITH wh AS (
  SELECT b.id, b.code, z.type,
         row_number() OVER (PARTITION BY (z.type = 'COLD') ORDER BY b.code) AS rn,
         count(*)     OVER (PARTITION BY (z.type = 'COLD')) AS cnt
  FROM bins b JOIN zones z ON z.id = b.zone_id
  WHERE z.type IN ('STORAGE','COLD')
), p AS (
  SELECT id, (category = 'Food & Beverage') AS cold FROM products
)
INSERT INTO seed_product_bin
SELECT p.id, w.id, true
FROM p JOIN wh w ON (w.type = 'COLD') = p.cold AND w.rn = 1 + (p.id * 7) % w.cnt;

-- secondary bin for every 3rd product (never the same as primary)
WITH wh AS (
  SELECT b.id, (z.type = 'COLD') AS cold,
         row_number() OVER (PARTITION BY (z.type = 'COLD') ORDER BY b.code) AS rn,
         count(*)     OVER (PARTITION BY (z.type = 'COLD')) AS cnt
  FROM bins b JOIN zones z ON z.id = b.zone_id WHERE z.type IN ('STORAGE','COLD')
)
INSERT INTO seed_product_bin
SELECT p.id, w.id, false
FROM products p
JOIN wh w ON w.cold = (p.category = 'Food & Beverage') AND w.rn = 1 + (p.id * 13 + 5) % w.cnt
WHERE p.id % 3 = 0
  AND w.id NOT IN (SELECT bin_id FROM seed_product_bin s WHERE s.product_id = p.id);

COMMIT;

-- ===== 02_opening_stock_and_purchases =====
-- 02: opening stock (90 days ago) + 60 purchase orders with receipts.
-- Only stock_movements are written here; script 04 builds the stock table from them.
BEGIN;

-- Opening stock: one ADJUSTMENT movement per product/bin.
INSERT INTO stock_movements (product_id, bin_id, type, quantity, reference_type, user_id, created_at)
SELECT s.product_id, s.bin_id, 'ADJUSTMENT',
       CASE WHEN s.is_primary THEN 60 + (s.product_id * 7) % 200 ELSE 20 + (s.product_id * 11) % 60 END,
       'OPENING_STOCK',
       (SELECT id FROM users WHERE email = 'worker01@wms.local'),
       now() - interval '90 days'
FROM seed_product_bin s;

-- 20 purchase orders
WITH w AS (SELECT array_agg(id ORDER BY email) a FROM users WHERE email LIKE 'worker%@wms.local'),
n AS (SELECT g AS n,
        CASE WHEN g <= 2 THEN 'DRAFT' WHEN g <= 5 THEN 'ORDERED'
             WHEN g <= 8 THEN 'PARTIALLY_RECEIVED' WHEN g <= 18 THEN 'RECEIVED'
             ELSE 'CANCELLED' END AS status
      FROM generate_series(1, 20) g)
INSERT INTO purchase_orders (po_number, supplier_id, status, order_date, expected_date, created_by)
SELECT 'PO-' || lpad(n::text, 5, '0'),
       1 + (n * 7) % 25,
       status,
       CASE WHEN status IN ('RECEIVED','PARTIALLY_RECEIVED') THEN current_date - (10 + (n * 3) % 75)
            ELSE current_date - (n % 9) END,
       CASE WHEN status IN ('RECEIVED','PARTIALLY_RECEIVED') THEN current_date - (10 + (n * 3) % 75) + 7
            ELSE current_date - (n % 9) + 10 END,
       w.a[1 + n % 10]
FROM n, w ORDER BY n;

-- 3 lines per PO (never an inactive product)
INSERT INTO po_lines (purchase_order_id, product_id, ordered_qty)
SELECT po.id,
       p, 20 + ((n * (k + 1) * 17) % 10) * 10
FROM purchase_orders po
CROSS JOIN LATERAL (SELECT substr(po.po_number, 4)::int AS n) x
CROSS JOIN generate_series(0, 2) k
CROSS JOIN LATERAL (SELECT ((n * 37 + k * 101) % 200) + 1 AS p0) y
CROSS JOIN LATERAL (SELECT CASE WHEN p0 % 50 = 0 THEN p0 - 1 ELSE p0 END AS p) z;

-- Receipts for RECEIVED (full) and PARTIALLY_RECEIVED (line 0 full, line 1 half, line 2 none)
WITH w AS (SELECT array_agg(id ORDER BY email) a FROM users WHERE email LIKE 'worker%@wms.local')
INSERT INTO receipts (purchase_order_id, received_by, received_at)
SELECT po.id, w.a[1 + substr(po.po_number, 4)::int % 10],
       (po.order_date + 7)::timestamptz + interval '9 hours' + (po.id % 6) * interval '1 hour'
FROM purchase_orders po, w
WHERE po.status IN ('RECEIVED', 'PARTIALLY_RECEIVED')
ORDER BY po.id;

INSERT INTO receipt_lines (receipt_id, product_id, bin_id, accepted_qty, rejected_qty)
SELECT r.id, l.product_id, sb.bin_id,
       CASE WHEN po.status = 'RECEIVED' THEN l.ordered_qty
            WHEN rn = 1 THEN l.ordered_qty
            ELSE floor(l.ordered_qty / 2) END,
       CASE WHEN po.id % 4 = 0 THEN 2 ELSE 0 END
FROM receipts r
JOIN purchase_orders po ON po.id = r.purchase_order_id
JOIN (SELECT *, row_number() OVER (PARTITION BY purchase_order_id ORDER BY id) rn FROM po_lines) l
     ON l.purchase_order_id = po.id
JOIN seed_product_bin sb ON sb.product_id = l.product_id AND sb.is_primary
WHERE po.status = 'RECEIVED' OR rn <= 2;

-- One RECEIPT movement per receipt line
INSERT INTO stock_movements (product_id, bin_id, type, quantity, reference_type, reference_id, user_id, created_at)
SELECT rl.product_id, rl.bin_id, 'RECEIPT', rl.accepted_qty, 'RECEIPT', r.id, r.received_by, r.received_at
FROM receipt_lines rl JOIN receipts r ON r.id = rl.receipt_id;

COMMIT;

-- ===== 03_customer_orders =====
-- 03: 80 customer orders over the last 4 weeks with pick tasks, packings, dispatches and PICK movements.
BEGIN;

WITH w AS (SELECT array_agg(id ORDER BY email) a FROM users WHERE email LIKE 'worker%@wms.local'),
n AS (
  SELECT g AS n,
         CASE WHEN g % 15 = 0 THEN 'CANCELLED'
              WHEN g - g / 15 <= 45 THEN 'DISPATCHED'
              WHEN g - g / 15 <= 53 THEN 'PACKED'
              WHEN g - g / 15 <= 60 THEN 'PICKED'
              WHEN g - g / 15 <= 68 THEN 'CONFIRMED'
              ELSE 'NEW' END AS status
  FROM generate_series(1, 80) g)
INSERT INTO customer_orders (order_number, customer_id, status, order_date, created_by)
SELECT 'SO-' || lpad(n::text, 5, '0'), 1 + (n * 11) % 60, status,
       current_date - (28 - n / 3), w.a[1 + n % 10]
FROM n, w ORDER BY n;

-- 2-4 lines per order (3 on average)
INSERT INTO order_lines (order_id, product_id, ordered_qty)
SELECT o.id, p, 1 + (n * (k + 1) * 7) % 12
FROM customer_orders o
CROSS JOIN LATERAL (SELECT substr(o.order_number, 4)::int AS n) x
CROSS JOIN generate_series(0, 3) k
CROSS JOIN LATERAL (SELECT ((n * 53 + k * 211) % 200) + 1 AS p0) y
CROSS JOIN LATERAL (SELECT CASE WHEN p0 % 50 = 0 THEN p0 - 1 ELSE p0 END AS p) z
WHERE k < 2 + n % 3;

-- Pick tasks for everything that was confirmed (not NEW / CANCELLED)
INSERT INTO pick_tasks (order_id, status, assigned_to, created_at, completed_at)
SELECT o.id,
       CASE WHEN o.status = 'CONFIRMED' THEN 'OPEN' ELSE 'COMPLETED' END,
       (SELECT array_agg(id ORDER BY email) FROM users WHERE email LIKE 'worker%@wms.local')[1 + o.id % 10],
       o.order_date::timestamptz + interval '10 hours',
       CASE WHEN o.status = 'CONFIRMED' THEN NULL ELSE o.order_date::timestamptz + interval '15 hours' END
FROM customer_orders o
WHERE o.status IN ('CONFIRMED','PICKED','PACKED','DISPATCHED')
ORDER BY o.id;

-- Pick lines: from the product's primary bin. A few short picks (first line, every 23rd order).
INSERT INTO pick_lines (pick_task_id, order_line_id, bin_id, requested_qty, picked_qty)
SELECT t.id, ol.id, sb.bin_id, ol.ordered_qty,
       CASE WHEN t.status = 'OPEN' THEN 0
            WHEN t.order_id % 23 = 0 AND ol.id = first_line.id AND ol.ordered_qty > 1 THEN ol.ordered_qty - 1
            ELSE ol.ordered_qty END
FROM pick_tasks t
JOIN order_lines ol ON ol.order_id = t.order_id
JOIN seed_product_bin sb ON sb.product_id = ol.product_id AND sb.is_primary
JOIN LATERAL (SELECT min(id) AS id FROM order_lines x WHERE x.order_id = t.order_id) first_line ON true;

-- Stock leaves the bin when the pick is completed
INSERT INTO stock_movements (product_id, bin_id, type, quantity, reference_type, reference_id, user_id, created_at)
SELECT ol.product_id, pl.bin_id, 'PICK', -pl.picked_qty, 'PICK_TASK', t.id, t.assigned_to, t.completed_at
FROM pick_lines pl
JOIN pick_tasks t ON t.id = pl.pick_task_id
JOIN order_lines ol ON ol.id = pl.order_line_id
WHERE t.status = 'COMPLETED' AND pl.picked_qty > 0;

-- Packings + dispatches
INSERT INTO packings (order_id, status, package_count, packed_by, packed_at)
SELECT o.id, 'PACKED', 1 + o.id % 4, t.assigned_to, t.completed_at + interval '3 hours'
FROM customer_orders o JOIN pick_tasks t ON t.order_id = o.id
WHERE o.status IN ('PACKED','DISPATCHED');

INSERT INTO dispatches (order_id, carrier, tracking_number, dispatched_at, dispatched_by)
SELECT o.id,
       (ARRAY['DHL','DPD','UPS','GLS','Hermes'])[1 + o.id % 5],
       'TRK' || lpad((o.id * 7919 % 1000000)::text, 9, '0'),
       t.completed_at + interval '1 day',
       t.assigned_to
FROM customer_orders o JOIN pick_tasks t ON t.order_id = o.id
WHERE o.status = 'DISPATCHED';

COMMIT;

-- ===== 04_build_stock =====
-- 04: stock table = sum of movements; reserved = open pick lines.
-- Then a cycle count creates ~5% zero-stock and ~8% low-stock products.
BEGIN;

INSERT INTO stock (product_id, bin_id, on_hand, reserved)
SELECT m.product_id, m.bin_id, sum(m.quantity),
       COALESCE((SELECT sum(pl.requested_qty)
                 FROM pick_lines pl
                 JOIN pick_tasks t ON t.id = pl.pick_task_id AND t.status = 'OPEN'
                 JOIN order_lines ol ON ol.id = pl.order_line_id
                 WHERE ol.product_id = m.product_id AND pl.bin_id = m.bin_id), 0)
FROM stock_movements m
GROUP BY m.product_id, m.bin_id;

-- Cycle count: target on_hand for chosen single-bin products
CREATE TEMP TABLE cc AS
SELECT s.id AS stock_id, s.product_id, s.bin_id, s.on_hand AS old_qty,
       CASE WHEN s.product_id % 15 = 7 AND s.reserved = 0 THEN 0
            WHEN s.product_id % 12 = 5 THEN greatest(s.reserved, floor(p.reorder_level / 2))
       END AS new_qty
FROM stock s JOIN products p ON p.id = s.product_id
WHERE s.product_id % 3 <> 0 AND (s.product_id % 15 = 7 OR s.product_id % 12 = 5);

INSERT INTO stock_movements (product_id, bin_id, type, quantity, reference_type, user_id, created_at)
SELECT product_id, bin_id, 'ADJUSTMENT', new_qty - old_qty, 'CYCLE_COUNT',
       (SELECT id FROM users WHERE email = 'worker02@wms.local'), now() - interval '1 day'
FROM cc WHERE new_qty IS NOT NULL AND new_qty <> old_qty;

UPDATE stock s SET on_hand = cc.new_qty
FROM cc WHERE cc.stock_id = s.id AND cc.new_qty IS NOT NULL;

DROP TABLE seed_product_bin;
COMMIT;

-- ----- cost price: 55-75% of the selling price (used for profit reports) -----
UPDATE products SET cost_price = round(price * (0.55 + (id % 5) * 0.05), 2);

-- ----- login accounts (demo passwords) -----
--   admin@wms.local    / Admin123!    (ADMIN)
--   manager@wms.local  / Manager123!  (MANAGER)
--   worker01..10@wms.local / Worker123!  (OPERATOR)
BEGIN;
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Admin User',    'admin@wms.local',   '$2b$10$W9mhvWUbUIeex61icKZyYO1uf/fE4cwKPLWlpoR99Tg13zJ4FJsGa', 'ADMIN'),
  ('Maria Manager', 'manager@wms.local', '$2b$10$XEvTc6O1nEFPr.aBtCDBteJ.MS66.Lc3r/r1Z9qL.lZ6EpWT9k4VO', 'MANAGER')
ON CONFLICT (email) DO UPDATE
  SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role, active = TRUE;

UPDATE users SET password_hash = '$2b$10$Ea0owE/zA158Wjbj007MZOOyqxS.YRENHyJuXhg0Hh2C6JSVSV/lu'
 WHERE email LIKE 'worker%@wms.local';
COMMIT;

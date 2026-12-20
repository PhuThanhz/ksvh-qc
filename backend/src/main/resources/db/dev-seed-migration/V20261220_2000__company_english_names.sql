-- CHỈ DEV (db/dev-seed-migration): bỏ phần chú thích trong ngoặc ở tên công ty mẫu và điền tên tiếng Anh.
-- Công ty đã được sửa tay (tên khác bản mẫu, hoặc đã có tên tiếng Anh) giữ nguyên.
UPDATE companies c
SET name = v.new_name, updated_at = now()
FROM (VALUES
    ('LOTUS', 'CÔNG TY CP TẬP ĐOÀN LOTUS (V-Lotus Holdings F&B)', 'CÔNG TY CP TẬP ĐOÀN LOTUS'),
    ('LOTUS-CENTRAL', 'CÔNG TY TNHH ẨM THỰC V-LOTUS MIỀN TRUNG (Đà Nẵng, Huế & Nha Trang)', 'CÔNG TY TNHH ẨM THỰC V-LOTUS MIỀN TRUNG'),
    ('LOTUS-LOG', 'CÔNG TY CP CHUỖI CUNG ỨNG LẠNH & LOGISTICS V-LOTUS (Cold Chain)', 'CÔNG TY CP CHUỖI CUNG ỨNG LẠNH & LOGISTICS V-LOTUS'),
    ('LOTUS-NORTH', 'CÔNG TY TNHH V-LOTUS MIỀN BẮC (Chi nhánh Hà Nội & Hải Phòng)', 'CÔNG TY TNHH V-LOTUS MIỀN BẮC'),
    ('LOTUS-SOUTH', 'CÔNG TY CP ẨM THỰC V-LOTUS MIỀN NAM (TP.HCM & Bình Dương)', 'CÔNG TY CP ẨM THỰC V-LOTUS MIỀN NAM')
) AS v(code, old_name, new_name)
WHERE c.code = v.code AND c.name = v.old_name;

UPDATE companies c
SET english_name = v.english_name, updated_at = now()
FROM (VALUES
    ('LOTUS', 'Lotus Group Joint Stock Company'),
    ('LOTUS-BAKERY', 'Conservo Vietnam Japanese Bakery & Cafe Co., Ltd.'),
    ('LOTUS-CAFE', 'V-Lotus Matcha Japanese Tea & Beverage Joint Stock Company'),
    ('LOTUS-CENTRAL', 'V-Lotus Central Vietnam Food & Beverage Co., Ltd.'),
    ('LOTUS-FINE', 'V-Lotus Fine Dining & Hospitality Co., Ltd.'),
    ('LOTUS-FOODS', 'V-Lotus Food Processing & Central Kitchen Co., Ltd.'),
    ('LOTUS-LOG', 'V-Lotus Cold Chain & Logistics Joint Stock Company'),
    ('LOTUS-NORTH', 'V-Lotus Northern Vietnam Co., Ltd.'),
    ('LOTUS-RETAIL', 'Ichiban Japanese Imported Food Retail Co., Ltd.'),
    ('LOTUS-SOUTH', 'V-Lotus Southern Vietnam Food & Beverage Joint Stock Company')
) AS v(code, english_name)
WHERE c.code = v.code AND c.english_name IS NULL;

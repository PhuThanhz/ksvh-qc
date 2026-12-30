-- Lỗi rủi ro cao (M3, M4): Cửa hàng trưởng phải ghi nguyên nhân và cách phòng tái diễn khi đánh dấu đã khắc phục.
ALTER TABLE findings ADD COLUMN root_cause text;
ALTER TABLE findings ADD COLUMN preventive_action text;
COMMENT ON COLUMN findings.root_cause IS 'Nguyên nhân gây lỗi; bắt buộc với mức M3, M4';
COMMENT ON COLUMN findings.preventive_action IS 'Cách phòng tái diễn; bắt buộc với mức M3, M4';

-- Ảnh đại diện do người dùng tự tải lên: lưu object key trong kho ảnh, NULL = chưa có (hiện chữ cái đầu của tên).
ALTER TABLE users ADD COLUMN avatar_key varchar(200);

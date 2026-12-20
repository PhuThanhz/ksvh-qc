-- Ảnh của nhân viên chưa có tài khoản đăng nhập. Có tài khoản thì dùng users.avatar_key.
ALTER TABLE employees ADD COLUMN avatar_key varchar(200);
COMMENT ON COLUMN employees.avatar_key IS 'Object key ảnh, chỉ dùng khi chưa liên kết tài khoản; liên kết thì chuyển sang tài khoản nếu tài khoản chưa có ảnh';

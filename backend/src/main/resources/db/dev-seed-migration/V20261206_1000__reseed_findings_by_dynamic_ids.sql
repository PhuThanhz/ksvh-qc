-- ============================================================================
-- V20261206_1000__reseed_findings_by_dynamic_ids.sql
-- Làm lại dữ liệu mẫu vòng đời lỗi của V20261120_2100 nhưng lấy ID lỗi động từ bảng findings
-- (bản cũ gán cứng ID 250–281, không khớp khi DB có dữ liệu khác). Không sửa migration cũ.
-- An toàn khi chạy trên DB đã có dữ liệu này:
--   * Cập nhật trạng thái lỗi và hội đồng phúc tra (xoá rồi thêm lại) cho kết quả như nhau.
--   * Sự kiện lỗi, thông báo, nhật ký chỉ thêm khi chưa có (kiểm tra bằng bản ghi đánh dấu).
--   * DB chưa có tài khoản mẫu (vd DB trắng) → bỏ qua toàn bộ.
-- ============================================================================

DO $$
DECLARE
    v_admin_id     BIGINT;
    v_lead_id      BIGINT;
    v_manager_id   BIGINT;
    v_inspector_id BIGINT;
    v_store_id     BIGINT;
    v_obm_id       BIGINT;
    v_exec_id      BIGINT;

    f_open         BIGINT[];
    f_confirmed    BIGINT[];
    f_appealed     BIGINT[];
    f_meeting      BIGINT[];
    f_overdue      BIGINT[];
    f_on_track     BIGINT[];
    f_pending_ver  BIGINT[];
    f_dismissed    BIGINT[];
    v_already_seeded BOOLEAN;
BEGIN
    SELECT id INTO v_admin_id     FROM users WHERE username = 'admin' LIMIT 1;
    SELECT id INTO v_lead_id      FROM users WHERE username = 'lead' LIMIT 1;
    SELECT id INTO v_manager_id   FROM users WHERE username = 'manager' LIMIT 1;
    SELECT id INTO v_inspector_id FROM users WHERE username = 'inspector' LIMIT 1;
    SELECT id INTO v_store_id     FROM users WHERE username = 'store' LIMIT 1;
    SELECT id INTO v_obm_id       FROM users WHERE username = 'obm' LIMIT 1;
    SELECT id INTO v_exec_id      FROM users WHERE username = 'executive' LIMIT 1;

    -- Chưa có tài khoản mẫu → không phải DB dev có dữ liệu mẫu, bỏ qua.
    IF v_admin_id IS NULL OR v_manager_id IS NULL OR v_lead_id IS NULL THEN
        RETURN;
    END IF;

    -- Bản ghi đánh dấu: đã có nghĩa là dữ liệu bổ sung (sự kiện, thông báo, nhật ký) đã được thêm trước đó.
    SELECT EXISTS (
        SELECT 1 FROM audit_logs
        WHERE action = 'PLAN_APPROVE' AND target_id = 'KH-202701-001'
          AND summary = 'Phê duyệt Kế hoạch kiểm tra Cao điểm Tết Nguyên Đán 2027'
    ) INTO v_already_seeded;

    -- Lấy các ID phát hiện thực tế từ bảng findings
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 4 OFFSET 0) INTO f_open;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 4 OFFSET 4) INTO f_confirmed;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 3 OFFSET 8) INTO f_appealed;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 3 OFFSET 11) INTO f_meeting;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 4 OFFSET 14) INTO f_overdue;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 4 OFFSET 18) INTO f_on_track;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 3 OFFSET 22) INTO f_pending_ver;
    SELECT ARRAY(SELECT id FROM findings ORDER BY id LIMIT 3 OFFSET 25) INTO f_dismissed;

    -- ========================================================================
    -- 1. CẬP NHẬT TRẠNG THÁI VÒNG ĐỜI CHO CÁC PHÁT HIỆN
    -- ========================================================================

    -- A. NHÓM OPEN (Chờ Cửa hàng trưởng xác nhận lỗi mới phát hiện)
    IF array_length(f_open, 1) > 0 THEN
        UPDATE findings
        SET status = 'OPEN',
            appeal_reason = NULL,
            appeal_evidence_urls = NULL,
            remediation_plan = NULL,
            remediation_evidence_urls = NULL,
            updated_at = now() - INTERVAL '3 hours'
        WHERE id = ANY(f_open);
    END IF;

    -- B. NHÓM CONFIRMED (Cửa hàng đã xác nhận, đang trong thời hạn lập kế hoạch khắc phục)
    IF array_length(f_confirmed, 1) > 0 THEN
        UPDATE findings
        SET status = 'CONFIRMED',
            updated_at = now() - INTERVAL '1 day'
        WHERE id = ANY(f_confirmed);
    END IF;

    -- C. NHÓM APPEALED (Cửa hàng đã nộp đơn khiếu nại, chờ Trưởng nhóm KSVH thụ lý)
    IF array_length(f_appealed, 1) > 0 THEN
        UPDATE findings
        SET status = 'APPEALED',
            appeal_round = 1,
            appeal_reason = 'Nhà hàng đã thay dầu chiên mới định kỳ. Kết quả đo phân cực TPM có thể do que đo dính cặn bột chiên. Đề nghị KSVH xem xét lại.',
            appeal_evidence_urls = 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800',
            appeal_submitted_at = now() - INTERVAL '1 day 4 hours',
            updated_at = now() - INTERVAL '1 day'
        WHERE id = ANY(f_appealed);
    END IF;

    -- D. NHÓM APPEAL_MEETING (Đang trong hội đồng họp phúc tra đa bên KSVH + OBM + CHT)
    IF array_length(f_meeting, 1) > 0 THEN
        UPDATE findings
        SET status = 'APPEAL_MEETING',
            appeal_round = 1,
            appeal_reason = 'Nhà hàng khẳng định hệ thống hút mùi và PCCC đã được bảo dưỡng. Khói xuất hiện do aptomat quạt hút bị nhảy tạm thời trong giờ cao điểm.',
            appeal_evidence_urls = 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800',
            appeal_submitted_at = now() - INTERVAL '2 days',
            updated_at = now() - INTERVAL '12 hours'
        WHERE id = ANY(f_meeting);
    END IF;

    -- E. NHÓM REMEDIATING - QUÁ HẠN (OVERDUE: Hạn khắc phục < hiện tại)
    IF array_length(f_overdue, 1) > 0 THEN
        UPDATE findings
        SET status = 'REMEDIATING',
            deadline_date = CURRENT_DATE - 3,
            remediation_target_date = CURRENT_DATE - 3,
            remediation_plan = 'Đang chờ hãng gửi linh kiện thay thế cảm biến nhiệt độ tủ bảo quản từ Nhật Bản.',
            updated_at = now() - INTERVAL '4 days'
        WHERE id = ANY(f_overdue);
    END IF;

    -- F. NHÓM REMEDIATING - ĐÚNG HẠN (ON-TRACK: Đang triển khai khắc phục)
    IF array_length(f_on_track, 1) > 0 THEN
        UPDATE findings
        SET status = 'REMEDIATING',
            deadline_date = CURRENT_DATE + 5,
            remediation_target_date = CURRENT_DATE + 4,
            remediation_plan = 'Đã đặt mua thớt kháng khuẩn chuẩn màu HACCP mới và tổ chức họp chấn chỉnh toàn bộ nhân viên ca bếp.',
            updated_at = now() - INTERVAL '1 day'
        WHERE id = ANY(f_on_track);
    END IF;

    -- G. NHÓM PENDING_VERIFICATION (Cửa hàng đã nộp báo cáo hoàn thành khắc phục, chờ KSVH nghiệm thu)
    IF array_length(f_pending_ver, 1) > 0 THEN
        UPDATE findings
        SET status = 'PENDING_VERIFICATION',
            remediation_plan = 'Đã tổng vệ sinh toàn bộ khu vực bẫy mỡ, bảo dưỡng đường ống thoát sàn và thay mới tấm lưới chắn rác inox 304.',
            remediation_evidence_urls = 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800,https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800',
            remediation_submitted_at = now() - INTERVAL '6 hours',
            updated_at = now() - INTERVAL '6 hours'
        WHERE id = ANY(f_pending_ver);
    END IF;

    -- H. NHÓM DISMISSED (Khiếu nại thành công, Trưởng phòng KSVH đã phê duyệt bác bỏ lỗi)
    IF array_length(f_dismissed, 1) > 0 THEN
        UPDATE findings
        SET status = 'DISMISSED',
            appeal_conclusion = 'DISMISSED',
            appeal_concluded_by = v_manager_id,
            updated_at = now() - INTERVAL '3 days'
        WHERE id = ANY(f_dismissed);
    END IF;

    -- ========================================================================
    -- 2. BỔ SUNG Ý KIẾN HỘI ĐỒNG PHÚC TRA (APPEAL_REVIEWS)
    -- ========================================================================
    IF array_length(f_meeting, 1) > 0 THEN
        DELETE FROM appeal_reviews WHERE finding_id = ANY(f_meeting);

        INSERT INTO appeal_reviews (finding_id, reviewer_id, is_ksvh_rep, verdict, comment, reviewed_at, appeal_round, created_at, updated_at)
        VALUES
            (f_meeting[1], v_obm_id, false, 'FINDING_INVALID', 'OBM xác nhận đã kiểm tra hợp đồng bảo trì PCCC của BQL tòa nhà. Đề nghị KSVH xem xét giảm mức xuống M2 hoặc huỷ lỗi.', now() - INTERVAL '1 day', 1, now() - INTERVAL '1 day', now() - INTERVAL '1 day'),
            (f_meeting[1], v_lead_id, true, 'PENDING', 'KSVH đang yêu cầu chuyên viên kiểm tra trích xuất video camera đối chứng tại thời điểm lập biên bản.', now() - INTERVAL '18 hours', 1, now() - INTERVAL '18 hours', now() - INTERVAL '18 hours');

        IF array_length(f_meeting, 1) > 1 THEN
            INSERT INTO appeal_reviews (finding_id, reviewer_id, is_ksvh_rep, verdict, comment, reviewed_at, appeal_round, created_at, updated_at)
            VALUES
                (f_meeting[2], v_obm_id, false, 'FINDING_INVALID', 'Nhà hàng đã xuất trình biên bản cắt điện kỹ thuật đột xuất của Điện lực. Đề nghị KSVH chấp thuận khiếu nại.', now() - INTERVAL '1 day 2 hours', 1, now() - INTERVAL '1 day 2 hours', now() - INTERVAL '1 day 2 hours'),
                (f_meeting[2], v_lead_id, true, 'FINDING_VALID', 'Tại thời điểm kiểm tra, thực phẩm đông lạnh đã có dấu hiệu rã đông chảy dịch. Ý kiến KSVH: Giữ nguyên lỗi.', now() - INTERVAL '12 hours', 1, now() - INTERVAL '12 hours', now() - INTERVAL '12 hours');
        END IF;

        IF array_length(f_meeting, 1) > 2 THEN
            INSERT INTO appeal_reviews (finding_id, reviewer_id, is_ksvh_rep, verdict, comment, reviewed_at, appeal_round, created_at, updated_at)
            VALUES
                (f_meeting[3], v_obm_id, false, 'FINDING_INVALID', 'Cơ sở đã giải trình rõ ràng và có hình ảnh chứng minh quy trình tiệt trùng. Đề xuất chấp thuận khiếu nại.', now() - INTERVAL '20 hours', 1, now() - INTERVAL '20 hours', now() - INTERVAL '20 hours');
        END IF;
    END IF;

    -- ========================================================================
    -- 3. BỔ SUNG LỊCH SỬ SỰ KIỆN PHÁT HIỆN (FINDING_EVENTS)
    -- ========================================================================
    IF NOT v_already_seeded THEN
        IF array_length(f_appealed, 1) > 0 THEN
            INSERT INTO finding_events (finding_id, action, from_status, to_status, actor_id, note, created_at)
            VALUES
                (f_appealed[1], 'APPEALED', 'CONFIRMED', 'APPEALED', v_store_id, 'Cửa hàng nộp đơn khiếu nại kèm hình ảnh que đo TPM', now() - INTERVAL '1 day 4 hours');
        END IF;

        IF array_length(f_meeting, 1) > 0 THEN
            INSERT INTO finding_events (finding_id, action, from_status, to_status, actor_id, note, created_at)
            VALUES
                (f_meeting[1], 'APPEAL_MEETING', 'APPEALED', 'APPEAL_MEETING', v_lead_id, 'Chuyển hội đồng phúc tra họp đánh giá đa bên', now() - INTERVAL '1 day');
        END IF;

        IF array_length(f_overdue, 1) > 0 THEN
            INSERT INTO finding_events (finding_id, action, from_status, to_status, actor_id, note, created_at)
            VALUES
                (f_overdue[1], 'OVERDUE', 'REMEDIATING', 'REMEDIATING', NULL, 'Hệ thống tự động ghi nhận quá hạn khắc phục (3 ngày)', now() - INTERVAL '3 days');
        END IF;

        IF array_length(f_pending_ver, 1) > 0 THEN
            INSERT INTO finding_events (finding_id, action, from_status, to_status, actor_id, note, created_at)
            VALUES
                (f_pending_ver[1], 'REMEDIATION_SUBMITTED', 'REMEDIATING', 'PENDING_VERIFICATION', v_store_id, 'Cửa hàng nộp báo cáo hoàn tất khắc phục và ảnh nghiệm thu', now() - INTERVAL '6 hours');
        END IF;

        IF array_length(f_dismissed, 1) > 0 THEN
            INSERT INTO finding_events (finding_id, action, from_status, to_status, actor_id, note, created_at)
            VALUES
                (f_dismissed[1], 'APPEAL_DISMISSED', 'APPEAL_MEETING', 'DISMISSED', v_manager_id, 'Trưởng phòng KSVH chấp thuận khiếu nại và ban hành quyết định bác bỏ lỗi', now() - INTERVAL '3 days');
        END IF;

        -- ========================================================================
        -- 4. BỔ SUNG THÔNG BÁO THỜI GIAN THỰC (NOTIFICATIONS)
        -- ========================================================================
        INSERT INTO notifications (user_id, type, title, body, link, read_at, created_at)
        VALUES
            (v_admin_id, 'SYSTEM', 'Sao lưu dữ liệu định kỳ hoàn tất', 'Hệ thống đã tự động sao lưu toàn bộ cơ sở dữ liệu và media lúc 02:00 sáng thành công.', '/admin/audit-logs', now() - INTERVAL '8 hours', now() - INTERVAL '8 hours'),
            (v_admin_id, 'PLAN_SUBMITTED', 'Dự thảo Kế hoạch Tháng 12/2026 cần phê duyệt', 'Trưởng nhóm KSVH Lê Quốc Tuấn đã trình duyệt Kế hoạch KSVH Cao điểm Noel & Tết 2027.', '/admin/inspections/plans', NULL, now() - INTERVAL '2 hours'),
            (v_manager_id, 'PLAN_SUBMITTED', 'Kế hoạch kiểm tra chuyên đề Kho Lạnh Tháng 12/2026', 'Trưởng nhóm KSVH đã gửi kế hoạch chuyên đề 35 nhà hàng, đang chờ phê duyệt.', '/admin/inspections/plans', NULL, now() - INTERVAL '3 hours'),
            (v_lead_id, 'REMEDIATION_SUBMITTED', 'Nhà hàng nộp minh chứng khắc phục: MK-BT', 'Marukame Udon Bến Thành đã hoàn thành khắc phục lỗi, chờ KSVH phân công nghiệm thu.', '/admin/inspections/findings', NULL, now() - INTERVAL '5 hours'),
            (v_inspector_id, 'INSPECTION_ASSIGNED', 'Bạn được phân công kiểm tra tại CoCo Ichibanya LM81', 'Lịch kiểm tra định kỳ đã được phê duyệt cho ngày 22/11/2026.', '/admin/inspections', NULL, now() - INTERVAL '1 hour'),
            (v_store_id, 'INSPECTION_SUBMITTED', 'Phiếu kiểm tra mới cần ký biên bản điện tử', 'Đoàn KSVH đã hoàn tất buổi đánh giá tại cơ sở. Vui lòng kiểm tra và xác nhận biên bản trong vòng 24h.', '/admin/inspections', NULL, now() - INTERVAL '2 hours');

        -- ========================================================================
        -- 5. BỔ SUNG NHẬT KÝ KIỂM TOÁN PHONG PHÚ (AUDIT_LOGS)
        -- ========================================================================
        INSERT INTO audit_logs (created_at, user_id, username, user_full_name, action, target_type, target_id, summary, ip_address, details)
        VALUES
            (now() - INTERVAL '1 hour', v_inspector_id, 'inspector', 'Võ Thành Đạt', 'INSPECTION_SUBMIT', 'INSPECTION', '1422', 'Gửi kết quả kiểm tra định kỳ tại Crescent Mall (Phát hiện 2 lỗi)', '192.168.1.45', '{"score": 94, "fail_items": 2}'),
            (now() - INTERVAL '3 hours', v_lead_id, 'lead', 'Lê Quốc Tuấn', 'PLAN_SUBMIT', 'INSPECTION_PLAN', 'KH-202701-001', 'Trình duyệt Kế hoạch KSVH Cao điểm Tết Nguyên Đán 2027', '192.168.1.12', '{"restaurants": 22, "inspectors": 6}'),
            (now() - INTERVAL '5 hours', v_admin_id, 'admin', 'Nguyễn Hoàng Minh', 'ROLE_PERMISSION_UPDATE', 'ROLE', 'STORE_MANAGER', 'Cập nhật phân quyền xem báo cáo tuân thủ nội bộ cho vai trò Cửa hàng trưởng', '192.168.1.2', '{"role": "STORE_MANAGER"}'),
            (now() - INTERVAL '1 day', v_manager_id, 'manager', 'Phạm Hồng Sơn', 'PLAN_APPROVE', 'INSPECTION_PLAN', 'KH-202701-001', 'Phê duyệt Kế hoạch kiểm tra Cao điểm Tết Nguyên Đán 2027', '192.168.1.10', '{"plan_id": "KH-202701-001", "status": "APPROVED"}');
    END IF;

END $$;

-- ============================================================================
-- V20261206_1100__seed_rich_schedule_calendar.sql  (CHỈ DEV – db/dev-seed-migration)
-- Dữ liệu mẫu cho tab "Lịch công việc" (/qc): kế hoạch + phân công theo ngày cho tài khoản thử
-- 'admin' và 'inspector', tính theo CURRENT_DATE nên luôn có lịch tháng hiện tại và tháng sau:
--   * Kế hoạch định kỳ tháng này (APPROVED): 18 lượt; ngày đã qua gắn biên bản COMPLETED có sẵn.
--   * Kế hoạch đột xuất tháng này (PENDING_APPROVAL): 4 lượt (hiện màu "đang xử lý").
--   * Kế hoạch định kỳ tháng sau (APPROVED): 12 lượt.
-- An toàn khi chạy lại: kế hoạch đã có plan_code thì bỏ qua. Thiếu tài khoản/nhà hàng/mẫu → bỏ qua.
-- Hàm phụ tạo trong pg_temp: tự mất khi hết phiên, không để lại gì trong schema.
-- ============================================================================

CREATE FUNCTION pg_temp.seed_demo_schedule_plan(
    p_code TEXT, p_title TEXT, p_kind TEXT, p_status TEXT, p_start DATE, p_end DATE,
    p_inspector BIGINT, p_creator BIGINT, p_approver BIGINT,
    p_restaurants BIGINT[], p_templates BIGINT[],
    p_count INT, p_offset INT, p_link_done BOOLEAN
) RETURNS VOID LANGUAGE plpgsql AS $fn$
DECLARE
    v_plan_id  BIGINT;
    v_days     INT := p_end - p_start + 1;
    v_date     DATE;
    v_rest     BIGINT;
    v_tpl      BIGINT;
    v_ins      BIGINT;
    v_n_rest   INT := array_length(p_restaurants, 1);
    v_n_tpl    INT := array_length(p_templates, 1);
BEGIN
    IF EXISTS (SELECT 1 FROM inspection_plans WHERE plan_code = p_code) THEN
        RETURN;
    END IF;

    INSERT INTO inspection_plans (plan_code, title, start_date, end_date, status, inspection_kind,
                                  created_by, approved_by, approved_at, notes)
    VALUES (p_code, p_title, p_start, p_end, p_status, p_kind, p_creator,
            CASE WHEN p_status = 'APPROVED' THEN p_approver END,
            CASE WHEN p_status = 'APPROVED' THEN p_start::timestamptz END,
            'Dữ liệu mẫu cho lịch công tác (dev)')
    RETURNING id INTO v_plan_id;

    FOR i IN 0 .. p_count - 1 LOOP
        -- Rải đều trong tháng, tránh Chủ nhật.
        v_date := p_start + (i * v_days / p_count) + 1;
        IF v_date > p_end THEN v_date := p_end; END IF;
        IF extract(isodow FROM v_date) = 7 THEN
            v_date := CASE WHEN v_date + 1 <= p_end THEN v_date + 1 ELSE v_date - 1 END;
        END IF;

        v_rest := p_restaurants[1 + (p_offset + i) % v_n_rest];
        v_tpl  := p_templates[1 + (p_offset + i) % v_n_tpl];

        -- Ngày đã qua: gắn một biên bản đã hoàn thành chưa thuộc phân công nào → hiện "Đã hoàn thành".
        v_ins := NULL;
        IF p_link_done AND v_date < CURRENT_DATE THEN
            SELECT ins.id INTO v_ins
            FROM inspections ins
            WHERE ins.status = 'COMPLETED'
              AND NOT EXISTS (SELECT 1 FROM inspection_plan_assignments a WHERE a.inspection_id = ins.id)
            ORDER BY ins.id
            LIMIT 1;
        END IF;

        INSERT INTO inspection_plan_assignments (plan_id, restaurant_id, inspector_id, template_id,
                                                 scheduled_date, deadline, sort_order, inspection_id, created_by)
        VALUES (v_plan_id, v_rest, p_inspector, v_tpl, v_date, v_date + 3, i, v_ins, p_creator)
        ON CONFLICT (plan_id, restaurant_id) DO NOTHING;
    END LOOP;
END
$fn$;

DO $$
DECLARE
    v_lead_id     BIGINT;
    v_manager_id  BIGINT;
    v_user        RECORD;
    v_restaurants BIGINT[];
    v_templates   BIGINT[];
    v_month       DATE := date_trunc('month', CURRENT_DATE)::date;
    v_next_month  DATE := (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month')::date;
    v_user_idx    INT := 0;
BEGIN
    SELECT id INTO v_lead_id    FROM users WHERE username = 'lead' LIMIT 1;
    SELECT id INTO v_manager_id FROM users WHERE username = 'manager' LIMIT 1;

    SELECT ARRAY(SELECT id FROM org_units WHERE unit_type = 'RESTAURANT' AND active ORDER BY id) INTO v_restaurants;
    SELECT ARRAY(SELECT id FROM inspection_templates WHERE active ORDER BY id) INTO v_templates;

    IF coalesce(array_length(v_restaurants, 1), 0) < 20 OR coalesce(array_length(v_templates, 1), 0) = 0 THEN
        RETURN;
    END IF;

    FOR v_user IN
        SELECT id, username FROM users WHERE username IN ('inspector', 'admin') ORDER BY username DESC
    LOOP
        -- Mỗi người một đoạn nhà hàng khác nhau để lịch hai người không giống hệt.
        PERFORM pg_temp.seed_demo_schedule_plan(
            'KH-DEMO-' || to_char(v_month, 'YYYYMM') || '-' || upper(v_user.username),
            'Kế hoạch định kỳ tháng ' || to_char(v_month, 'MM/YYYY') || ' (dữ liệu mẫu)',
            'PERIODIC', 'APPROVED', v_month, (v_month + INTERVAL '1 month - 1 day')::date,
            v_user.id, v_lead_id, v_manager_id, v_restaurants, v_templates,
            18, v_user_idx * 18, TRUE);

        PERFORM pg_temp.seed_demo_schedule_plan(
            'KH-DEMO-DX-' || to_char(v_month, 'YYYYMM') || '-' || upper(v_user.username),
            'Kiểm tra đột xuất tháng ' || to_char(v_month, 'MM/YYYY') || ' (chờ duyệt, dữ liệu mẫu)',
            'SURPRISE', 'PENDING_APPROVAL', v_month, (v_month + INTERVAL '1 month - 1 day')::date,
            v_user.id, v_lead_id, NULL, v_restaurants, v_templates,
            4, 40 + v_user_idx * 4, FALSE);

        PERFORM pg_temp.seed_demo_schedule_plan(
            'KH-DEMO-' || to_char(v_next_month, 'YYYYMM') || '-' || upper(v_user.username),
            'Kế hoạch định kỳ tháng ' || to_char(v_next_month, 'MM/YYYY') || ' (dữ liệu mẫu)',
            'PERIODIC', 'APPROVED', v_next_month, (v_next_month + INTERVAL '1 month - 1 day')::date,
            v_user.id, v_lead_id, v_manager_id, v_restaurants, v_templates,
            12, 10 + v_user_idx * 12, FALSE);

        v_user_idx := v_user_idx + 1;
    END LOOP;
END $$;

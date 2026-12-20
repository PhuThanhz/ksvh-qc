package vn.ksvh.qc.inspection;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import vn.ksvh.qc.inspection.domain.AppealVerdict;
import vn.ksvh.qc.inspection.domain.FindingStatus;
import vn.ksvh.qc.inspection.dto.AppealReviewRequest;
import vn.ksvh.qc.inspection.service.FindingService;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Hai người thẩm định cuối cùng gửi ý kiến đồng thời: mỗi giao dịch không được thấy người kia "còn PENDING"
 * rồi bỏ qua bước chốt, khiến lỗi kẹt mãi ở APPEALED. Test này cần giao dịch thật (commit) nên không chạy
 * trong transaction rollback của ApiTestSupport; dữ liệu tạo ra được xoá ở {@link #cleanUp()}.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class AppealReviewConcurrencyTests extends ApiTestSupport {

    @Autowired
    private FindingService findingService;

    @Autowired
    private PlatformTransactionManager txManager;

    private final List<Long> userIds = new ArrayList<>();
    private Long companyId;
    private Long storeId;
    private Long groupId;
    private Long criterionId;
    private Long inspectionId;

    @Test
    void concurrentLastReviewsStillConcludeAppeal() throws Exception {
        long inspector = user("qc_conc");
        long reviewerA = user("rv_a_conc");
        long reviewerB = user("rv_b_conc");
        long findingId = seedAppealedFinding(inspector, reviewerA, reviewerB);

        CountDownLatch releaseA = new CountDownLatch(1);
        CompletableFuture<Void> txA = CompletableFuture.runAsync(() -> new TransactionTemplate(txManager).executeWithoutResult(s -> {
            findingService.submitAppealReview(findingId, new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "A"), actor(reviewerA));
            try {
                // Giữ giao dịch A mở (chưa commit) trong lúc B gửi ý kiến
                releaseA.await(30, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }));
        // Đợi A ghi xong ý kiến (dòng appeal_review của A đã bị A khoá) trước khi B chạy
        waitUntilReviewLocked(findingId, reviewerA);

        CompletableFuture<Void> txB = CompletableFuture.runAsync(() ->
                findingService.submitAppealReview(findingId, new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "B"), actor(reviewerB)));
        try {
            // Có khoá: B phải chờ A. Không khoá: B xong ngay, thấy A còn PENDING nên không chốt.
            txB.get(2, TimeUnit.SECONDS);
        } catch (TimeoutException expectedWhenLocked) {
            // B đang chờ khoá dòng finding của A – đúng mong đợi
        } finally {
            releaseA.countDown();
        }
        txA.get(30, TimeUnit.SECONDS);
        txB.get(30, TimeUnit.SECONDS);

        String status = jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, findingId);
        assertThat(status).isEqualTo(FindingStatus.DISMISSED.name());
    }

    /** A đã gửi ý kiến khi giao dịch A giữ khoá dòng finding hoặc dòng appeal_review (không chặn đọc thường). */
    private void waitUntilReviewLocked(long findingId, long reviewerId) throws InterruptedException {
        for (int i = 0; i < 100; i++) {
            Integer locks = jdbc.queryForObject("""
                    SELECT count(*) FROM pg_locks l JOIN pg_class c ON c.oid = l.relation
                    WHERE c.relname = 'appeal_reviews' AND l.mode = 'RowExclusiveLock' AND l.granted
                    """, Integer.class);
            if (locks != null && locks > 0) {
                return;
            }
            Thread.sleep(50);
        }
        throw new AssertionError("Giao dịch A chưa ghi ý kiến thẩm định sau 5 giây (finding #" + findingId + ", reviewer #" + reviewerId + ")");
    }

    private long seedAppealedFinding(long inspector, long reviewerA, long reviewerB) {
        companyId = jdbc.queryForObject("INSERT INTO companies(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "C-CONC-" + suffix, "Công ty " + suffix);
        storeId = jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, active, created_at, updated_at)
                VALUES (?, ?, ?, 'RESTAURANT', 10.76, 106.66, 150, true, NOW(), NOW()) RETURNING id
                """, Long.class, companyId, "ST-CONC-" + suffix, "Cửa hàng " + suffix);
        groupId = jdbc.queryForObject("INSERT INTO criterion_groups(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "GRP-CONC-" + suffix, "Nhóm " + suffix);
        criterionId = jdbc.queryForObject("INSERT INTO criteria(group_id, code, name, base_impact, active, created_at, updated_at) VALUES (?, ?, ?, 2, true, NOW(), NOW()) RETURNING id",
                Long.class, groupId, "C-CONC-" + suffix, "Tiêu chí " + suffix);
        inspectionId = jdbc.queryForObject("""
                INSERT INTO inspections (code, restaurant_id, inspector_id, inspection_type, inspection_mode, status, created_at, updated_at)
                VALUES (?, ?, ?, 'SURPRISE', 'ON_SITE', 'SUBMITTED', NOW(), NOW()) RETURNING id
                """, Long.class, "CONC-" + suffix, storeId, inspector);
        long itemId = jdbc.queryForObject("""
                INSERT INTO inspection_items (inspection_id, criterion_id, criterion_code, criterion_name, base_impact, result, sort_order)
                VALUES (?, ?, ?, ?, 2, 'FAIL', 1) RETURNING id
                """, Long.class, inspectionId, criterionId, "C-CONC-" + suffix, "Tiêu chí " + suffix);
        long findingId = jdbc.queryForObject("""
                INSERT INTO findings (inspection_id, inspection_item_id, restaurant_id, criterion_id, base_impact, effective_impact,
                                      violation_count, calculated_score, risk_level_code, risk_level_name, remediation_days,
                                      deadline_date, status, appeal_round, appeal_reason, description, created_at, updated_at)
                VALUES (?, ?, ?, ?, 2, 2, 1, 2, 'M1', 'Mức M1', 7, CURRENT_DATE + 7, 'APPEALED', 1, 'Khiếu nại', 'Lỗi test', NOW(), NOW())
                RETURNING id
                """, Long.class, inspectionId, itemId, storeId, criterionId);
        jdbc.update("INSERT INTO appeal_reviews (finding_id, reviewer_id, is_ksvh_rep, verdict, appeal_round) VALUES (?, ?, true, 'PENDING', 1)", findingId, reviewerA);
        jdbc.update("INSERT INTO appeal_reviews (finding_id, reviewer_id, is_ksvh_rep, verdict, appeal_round) VALUES (?, ?, false, 'PENDING', 1)", findingId, reviewerB);
        return findingId;
    }

    private long user(String prefix) {
        long id = insertUser(prefix + "_" + suffix, RoleCodes.KSVH_INSPECTOR);
        userIds.add(id);
        return id;
    }

    private static CurrentUser actor(long id) {
        return new CurrentUser(id, "user" + id, Set.of());
    }

    @AfterEach
    void cleanUp() {
        if (inspectionId != null) {
            jdbc.update("DELETE FROM finding_occurrences WHERE restaurant_id = ?", storeId);
            jdbc.update("DELETE FROM inspections WHERE id = ?", inspectionId);
        }
        if (!userIds.isEmpty()) {
            String ids = userIds.stream().map(String::valueOf).reduce((a, b) -> a + "," + b).orElseThrow();
            jdbc.update("DELETE FROM notification_dispatches WHERE user_id IN (" + ids + ")");
            jdbc.update("DELETE FROM notifications WHERE user_id IN (" + ids + ")");
            jdbc.update("DELETE FROM audit_logs WHERE user_id IN (" + ids + ")");
        }
        if (criterionId != null) jdbc.update("DELETE FROM criteria WHERE id = ?", criterionId);
        if (groupId != null) jdbc.update("DELETE FROM criterion_groups WHERE id = ?", groupId);
        if (storeId != null) jdbc.update("DELETE FROM org_units WHERE id = ?", storeId);
        if (companyId != null) jdbc.update("DELETE FROM companies WHERE id = ?", companyId);
        for (Long id : userIds) {
            jdbc.update("DELETE FROM users WHERE id = ?", id);
        }
    }
}

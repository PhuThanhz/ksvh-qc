package vn.ksvh.qc.employee.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.employee.domain.EmployeeRepository;
import vn.ksvh.qc.employee.domain.JobTitle;
import vn.ksvh.qc.employee.domain.JobTitleRepository;
import vn.ksvh.qc.employee.dto.JobTitleRequest;
import vn.ksvh.qc.employee.dto.JobTitleResponse;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.error.NotFoundException;
import vn.ksvh.qc.shared.web.PageResponse;
import vn.ksvh.qc.shared.web.SortKeys;

import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

/** Danh mục chức danh. Mã do server tự sinh; chức danh không liên quan tới quyền của tài khoản. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobTitleService {

    /** Trường được phép sắp xếp ở danh sách chức danh. */
    private static final SortKeys<JobTitle> SORT_KEYS = new SortKeys<JobTitle>()
            .fields("code", "name", "active", "createdAt", "updatedAt")
            .sql("employeeCount", Long.class, "(select count(*) from employees e where e.job_title_id = ?)", "id");

    private static final String CODE_PREFIX = "CD-";

    private final JobTitleRepository jobTitleRepository;
    private final EmployeeRepository employeeRepository;

    public PageResponse<JobTitleResponse> search(String keyword, Boolean active, Pageable pageable) {
        Specification<JobTitle> spec = Specification.unrestricted();
        if (StringUtils.hasText(keyword)) {
            String kw = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("code")), kw),
                    cb.like(cb.lower(root.get("name")), kw)));
        }
        if (active != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("active"), active));
        }
        Page<JobTitle> page = SORT_KEYS.search(spec, pageable, jobTitleRepository::findAll);
        Map<Long, Long> counts = employeeCounts(page.getContent().stream().map(JobTitle::getId).toList());
        return PageResponse.of(page, t -> JobTitleResponse.from(t, counts.getOrDefault(t.getId(), 0L)));
    }

    public JobTitleResponse get(Long id) {
        return toResponse(load(id));
    }

    @Transactional
    public JobTitleResponse create(JobTitleRequest req) {
        JobTitle t = new JobTitle();
        apply(t, req);
        t.setCode(nextCode());
        return toResponse(jobTitleRepository.saveAndFlush(t));
    }

    @Transactional
    public JobTitleResponse update(Long id, JobTitleRequest req) {
        JobTitle t = load(id);
        apply(t, req);
        return toResponse(jobTitleRepository.saveAndFlush(t));
    }

    @Transactional
    public void delete(Long id) {
        JobTitle t = load(id);
        long count = employeeRepository.countByJobTitleId(id);
        if (count > 0) {
            throw new BusinessException(ErrorCode.JOB_TITLE_IN_USE,
                    "Chức danh '%s' đang gán cho %d nhân viên, không thể xoá. Bạn có thể chuyển sang ngưng sử dụng"
                            .formatted(t.getName(), count));
        }
        jobTitleRepository.delete(t);
    }

    /** Tên chức danh theo id, cho hồ sơ nhân viên. */
    Map<Long, String> names(Collection<Long> ids) {
        List<Long> distinct = ids.stream().filter(Objects::nonNull).distinct().toList();
        return distinct.isEmpty() ? Map.of() : jobTitleRepository.findAllById(distinct).stream()
                .collect(Collectors.toMap(JobTitle::getId, JobTitle::getName));
    }

    /** Chức danh chọn mới cho nhân viên phải tồn tại và đang sử dụng. */
    void requireActive(Long id) {
        if (jobTitleRepository.findById(id).filter(JobTitle::isActive).isEmpty()) {
            throw new BusinessException(ErrorCode.EMPLOYEE_INVALID_JOB_TITLE, "Chức danh không tồn tại hoặc đã ngưng sử dụng");
        }
    }

    /** Tìm theo mã hoặc tên (nhập Excel). */
    Optional<JobTitle> findByCodeOrName(String text) {
        String value = text.trim();
        return jobTitleRepository.findByCodeIgnoreCase(value).or(() -> jobTitleRepository.findByNameIgnoreCase(value));
    }

    private void apply(JobTitle t, JobTitleRequest req) {
        String name = req.name().trim();
        if (takenByOther(jobTitleRepository.findByNameIgnoreCase(name), t)) {
            throw new BusinessException(ErrorCode.JOB_TITLE_TAKEN, "Chức danh '%s' đã có trong danh mục".formatted(name));
        }
        t.setName(name);
        t.setActive(req.active());
    }

    /** Mã tự sinh CD-<số thứ tự 3 chữ số>, bỏ qua số đã dùng. */
    private String nextCode() {
        long seq = jobTitleRepository.countByCodeStartingWithIgnoreCase(CODE_PREFIX) + 1;
        String code = CODE_PREFIX + "%03d".formatted(seq);
        while (jobTitleRepository.findByCodeIgnoreCase(code).isPresent()) {
            code = CODE_PREFIX + "%03d".formatted(++seq);
        }
        return code;
    }

    private static boolean takenByOther(Optional<JobTitle> found, JobTitle self) {
        return found.filter(f -> !Objects.equals(f.getId(), self.getId())).isPresent();
    }

    private JobTitle load(Long id) {
        return jobTitleRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy chức danh #" + id));
    }

    private JobTitleResponse toResponse(JobTitle t) {
        return JobTitleResponse.from(t, employeeRepository.countByJobTitleId(t.getId()));
    }

    private Map<Long, Long> employeeCounts(List<Long> ids) {
        return ids.isEmpty() ? Map.of() : employeeRepository.countByJobTitles(ids).stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));
    }
}

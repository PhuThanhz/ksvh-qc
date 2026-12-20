package vn.ksvh.qc.employee.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.ksvh.qc.employee.domain.JobTitle;
import vn.ksvh.qc.employee.domain.JobTitleRepository;
import vn.ksvh.qc.employee.dto.JobTitleRequest;
import vn.ksvh.qc.shared.excel.*;
import vn.ksvh.qc.shared.excel.ExcelImporter.Outcome;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Nhập / xuất Excel danh mục chức danh. Mã do hệ thống sinh nên dòng mới để trống mã. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobTitleExcelService {

    static final String CODE = "Mã chức danh", NAME = "Tên chức danh", ACTIVE = "Đang sử dụng";

    private final JobTitleRepository jobTitleRepository;
    private final JobTitleService jobTitleService;
    private final ExcelImporter importer;

    private record Row(String code, String name, Boolean active) {}

    private static ExcelSheet<Row> sheet(List<Row> rows) {
        return ExcelSheet.of("Chức danh", "DANH MỤC CHỨC DANH", rows)
                .column(CODE, 18, Row::code).note("Thêm mới: để trống, hệ thống tự sinh mã. Sửa: giữ nguyên mã đã xuất.")
                .column(NAME, 40, Row::name).required().note("Không trùng với chức danh khác.")
                .column(ACTIVE, 14, Row::active).options("Có", "Không");
    }

    public byte[] export() {
        return ExcelWriter.export(List.of(sheet(jobTitleRepository.findAll(Sort.by("name")).stream()
                .map(t -> new Row(t.getCode(), t.getName(), t.isActive())).toList())));
    }

    public byte[] template() {
        return ExcelWriter.template(List.of(sheet(List.of())), List.of(
                "Thêm chức danh mới: để trống cột Mã chức danh, hệ thống tự sinh mã.",
                "Đổi tên chức danh: xuất file Excel, sửa tên, giữ nguyên mã rồi nhập lại."));
    }

    @Transactional
    public ImportResult importFile(MultipartFile file, boolean commit) {
        try (ExcelImportFile excel = ExcelImportFile.open(file)) {
            List<ExcelRow> rows = excel.rows(sheet(List.of()), true);
            ExcelImporter.Session session = importer.start(commit);
            session.rows(rows, row -> {
                Optional<JobTitle> existing = find(row.text(CODE), row.text(NAME));
                boolean active = row.bool(ACTIVE, existing.map(JobTitle::isActive).orElse(true));
                JobTitleRequest req = session.validate(new JobTitleRequest(row.text(NAME), active), row, Map.of("name", NAME));
                if (existing.isPresent()) {
                    jobTitleService.update(existing.get().getId(), req);
                    return Outcome.UPDATED;
                }
                jobTitleService.create(req);
                return Outcome.CREATED;
            });
            return session.finish();
        }
    }

    /** Có mã thì mã phải tồn tại; không có mã thì khớp theo tên để không tạo trùng. */
    private Optional<JobTitle> find(String code, String name) {
        if (code != null) {
            return Optional.of(jobTitleRepository.findByCodeIgnoreCase(code).orElseThrow(() -> new ExcelCellException(CODE,
                    "Không tìm thấy chức danh có mã \"%s\". Thêm mới thì để trống cột này".formatted(code))));
        }
        return name == null ? Optional.empty() : jobTitleRepository.findByNameIgnoreCase(name);
    }
}

package vn.ksvh.qc.employee.web;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.ksvh.qc.employee.service.JobTitleExcelService;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.shared.excel.ExcelResponses;
import vn.ksvh.qc.shared.excel.ImportResult;
import vn.ksvh.qc.shared.web.ApiPaths;

/** Nhập / xuất Excel danh mục chức danh. commit=false: chỉ kiểm tra. */
@RestController
@RequestMapping(ApiPaths.V1 + "/job-titles")
@RequiredArgsConstructor
public class JobTitleExcelController {

    private static final String CAN_READ = "hasAuthority('" + PermissionCodes.EMPLOYEE_READ + "')";
    private static final String CAN_MANAGE = "hasAuthority('" + PermissionCodes.EMPLOYEE_MANAGE + "')";

    private final JobTitleExcelService service;

    @GetMapping("/export")
    @PreAuthorize(CAN_READ)
    public ResponseEntity<byte[]> export() {
        return ExcelResponses.file("Danh-muc-chuc-danh", service.export());
    }

    @GetMapping("/import-template")
    @PreAuthorize(CAN_MANAGE)
    public ResponseEntity<byte[]> template() {
        return ExcelResponses.file("Mau-nhap-chuc-danh", service.template());
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(CAN_MANAGE)
    public ImportResult importFile(@RequestPart("file") MultipartFile file, @RequestParam(defaultValue = "false") boolean commit) {
        return service.importFile(file, commit);
    }
}

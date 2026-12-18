import { CheckCircleFilled, DownloadOutlined, FileExcelFilled, InboxOutlined } from '@ant-design/icons'
import { Button, Flex, Typography, Upload } from 'antd'
import { EXCEL_ACCEPT, EXCEL_GREEN, EXCEL_MAX_BYTES } from '@/components/excel/excel.constants'

export interface ExcelFilePickerProps {
  sheets?: readonly string[]
  downloading: boolean
  validating: boolean
  onDownloadTemplate: () => void
  onPick: (file: File) => void
  onInvalid: (message: string) => void
}

const RULES = [
  'Dùng đúng file mẫu: giữ nguyên tên sheet và tiêu đề cột (cột có dấu * là bắt buộc).',
  'Mã đã có trong hệ thống sẽ được cập nhật, mã mới sẽ được thêm.',
  'Hệ thống kiểm tra toàn bộ file trước; có lỗi ở bất kỳ dòng nào thì chưa ghi gì cả.',
]

/** Bước 1 của nhập Excel: tải file mẫu và chọn file (.xlsx, ≤ 5 MB). */
export function ExcelFilePicker({ sheets, downloading, validating, onDownloadTemplate, onPick, onInvalid }: ExcelFilePickerProps) {
  return (
    <Flex vertical gap={16} className="excel-picker">
      <div className="excel-picker__template-card">
        <div className="excel-picker__icon-badge" aria-hidden="true">
          <FileExcelFilled />
        </div>
        <Flex vertical flex={1} style={{ minWidth: 220, gap: 2 }}>
          <Typography.Text strong style={{ fontSize: 14.5, color: '#0f172a' }}>
            Bước 1 · Tải file mẫu
          </Typography.Text>
          <Typography.Text style={{ fontSize: 13, color: '#475569', lineHeight: 1.45 }}>
            File có sheet Hướng dẫn, ô chọn sẵn giá trị và ghi chú ở từng cột
            {sheets && sheets.length > 0 ? ` · Gồm: ${sheets.join(', ')}` : ''}.
          </Typography.Text>
        </Flex>
        <Button
          className="excel-picker__download-btn"
          icon={<DownloadOutlined />}
          loading={downloading}
          onClick={onDownloadTemplate}
        >
          Tải file mẫu
        </Button>
      </div>

      <div>
        <Typography.Text strong style={{ display: 'block', marginBottom: 8, fontSize: 14, color: '#0f172a' }}>
          Bước 2 · Chọn file đã điền dữ liệu
        </Typography.Text>
        <Upload.Dragger
          className="excel-picker__dragger"
          accept={EXCEL_ACCEPT}
          multiple={false}
          showUploadList={false}
          disabled={validating}
          beforeUpload={(file) => {
            if (!file.name.toLowerCase().endsWith('.xlsx')) onInvalid('Chỉ nhận file Excel .xlsx')
            else if (file.size > EXCEL_MAX_BYTES) onInvalid('File vượt quá 5 MB, hãy chia nhỏ file')
            else onPick(file)
            return false
          }}
        >
          <div className="excel-picker__drop-icon" aria-hidden="true">
            <InboxOutlined />
          </div>
          <p className="excel-picker__drop-title">
            {validating ? 'Đang kiểm tra file…' : 'Kéo thả file vào đây hoặc bấm để chọn'}
          </p>
          <p className="excel-picker__drop-hint">Định dạng .xlsx · Tối đa 5 MB · Tối đa 5.000 dòng mỗi sheet</p>
        </Upload.Dragger>
      </div>

      <div className="excel-picker__rules">
        {RULES.map((r) => (
          <div key={r} className="excel-picker__rule">
            <CheckCircleFilled style={{ color: EXCEL_GREEN, flexShrink: 0, marginTop: 3 }} />
            <span>{r}</span>
          </div>
        ))}
      </div>
    </Flex>
  )
}

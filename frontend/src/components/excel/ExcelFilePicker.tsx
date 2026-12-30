import { CloudUploadOutlined, DownloadOutlined, FileExcelFilled } from '@ant-design/icons'
import { Button, Flex, Upload } from 'antd'
import { EXCEL_ACCEPT, EXCEL_MAX_BYTES } from '@/components/excel/excel.constants'

export interface ExcelFilePickerProps {
  sheets?: readonly string[]
  /** Câu hướng dẫn cách khớp dòng với dữ liệu cũ; mặc định khớp theo mã. */
  matchNote?: string
  downloading: boolean
  validating: boolean
  onDownloadTemplate: () => void
  onPick: (file: File) => void
  onInvalid: (message: string) => void
}

const DEFAULT_MATCH_NOTE = 'Mã đã có trong hệ thống sẽ được cập nhật, mã mới sẽ được thêm.'
const rules = (matchNote: string) => [
  'Dùng đúng file mẫu: giữ nguyên tên sheet và tiêu đề cột (cột có dấu * là bắt buộc).',
  matchNote,
  'Hệ thống kiểm tra toàn bộ file trước; có lỗi ở bất kỳ dòng nào thì chưa ghi gì cả.',
]

/** Bước 1 của nhập Excel: tải file mẫu và chọn file (.xlsx, ≤ 5 MB). */
export function ExcelFilePicker({ sheets, matchNote = DEFAULT_MATCH_NOTE, downloading, validating, onDownloadTemplate, onPick, onInvalid }: ExcelFilePickerProps) {
  return (
    <Flex vertical gap={20} className="excel-picker">
      <section>
        <h3 className="excel-picker__title">Chưa có file mẫu?</h3>
        <div className="excel-picker__template-card">
          <div className="excel-picker__icon-badge" aria-hidden="true">
            <FileExcelFilled />
          </div>
          <div className="excel-picker__template-text">
            <div className="excel-picker__name">File mẫu Excel</div>
            <div className="excel-picker__hint">
              {sheets && sheets.length > 0 ? `Gồm: ${sheets.join(', ')}. ` : ''}Có sẵn hướng dẫn và ô chọn giá trị.
            </div>
          </div>
          <Button
            className="excel-picker__download-btn"
            icon={<DownloadOutlined />}
            loading={downloading}
            onClick={onDownloadTemplate}
          >
            Tải về
          </Button>
        </div>
      </section>

      <section>
        <h3 className="excel-picker__title">File đã điền dữ liệu</h3>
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
            <CloudUploadOutlined />
          </div>
          <p className="excel-picker__drop-title">
            {validating ? 'Đang kiểm tra file…' : 'Kéo thả file vào đây hoặc bấm để chọn'}
          </p>
          <p className="excel-picker__drop-hint">Định dạng .xlsx · Tối đa 5 MB · Tối đa 5.000 dòng mỗi sheet</p>
        </Upload.Dragger>
      </section>

      <ul className="excel-picker__rules">
        {rules(matchNote).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </Flex>
  )
}

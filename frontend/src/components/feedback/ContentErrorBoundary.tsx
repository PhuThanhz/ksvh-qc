import { HomeOutlined, ReloadOutlined, RollbackOutlined } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Space } from 'antd'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ErrorState } from '@/components/feedback/ErrorState'

interface State {
  hasError: boolean
  error: Error | null
}

class InnerErrorBoundary extends Component<{ children: ReactNode; onRetry: () => void; onBack: () => void; onHome: () => void }, State> {
  override state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  override componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Đã bắt lỗi ở ErrorBoundary cấp nội dung để không làm sập layout
  }

  private handleRetry = () => {
    this.props.onRetry()
    this.setState({ hasError: false, error: null })
  }

  override render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          kind={500}
          title="Trang này đang gặp sự cố"
          description={
            <>
              Bấm "Thử lại" để tải lại dữ liệu. Các trang khác vẫn dùng bình thường.
              {this.state.error?.message && <details className="error-state__detail"><summary>Chi tiết lỗi</summary>{this.state.error.message}</details>}
            </>
          }
          extra={
            <Space wrap size={8} style={{ justifyContent: 'center' }}>
              <Button type="primary" icon={<ReloadOutlined />} onClick={this.handleRetry}>Thử lại</Button>
              <Button icon={<RollbackOutlined />} onClick={this.props.onBack}>Về trang trước</Button>
              <Button icon={<HomeOutlined />} onClick={this.props.onHome}>Về trang chủ</Button>
            </Space>
          }
        />
      )
    }

    return this.props.children
  }
}

/**
 * ErrorBoundary ở cấp nội dung trang:
 * - Bao quanh <Outlet /> trong AdminLayout / MobileLayout
 * - Bắt lỗi render từ bất kỳ ô bảng hay trang nào
 * - Giữ nguyên sidebar, header, menu điều hướng
 * - Tự động reset trạng thái lỗi khi đổi route (qua useLocation)
 */
export function ContentErrorBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (
    <InnerErrorBoundary
      key={location.pathname}
      // Bỏ dữ liệu đã lưu của trang hỏng để lần thử lại tải mới từ máy chủ
      onRetry={() => queryClient.removeQueries({ type: 'inactive' })}
      onBack={() => navigate(-1)}
      onHome={() => navigate(location.pathname.startsWith('/qc') ? '/qc' : '/admin')}
    >
      {children}
    </InnerErrorBoundary>
  )
}

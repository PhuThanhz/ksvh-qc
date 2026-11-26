import { Button } from 'antd-mobile'

interface Props {
  pendingCount: number
  isPending: boolean
  ratedCount: number
  totalCriteria: number
  onSubmit: () => void
}

/** Thanh gửi phiếu dính đáy: nút chính pill 44px, tối đa 480px khi màn rộng. */
export function ExecutionSubmitBar({ pendingCount, isPending, ratedCount, totalCriteria, onSubmit }: Props) {
  const remaining = totalCriteria - ratedCount

  return (
    <div
      style={{
        // Dính đáy vùng cuộn <main> → luôn rộng đúng bằng khung (điện thoại, iPad, PC).
        position: 'sticky',
        bottom: 0,
        zIndex: 100,
        padding: '10px 16px calc(10px + env(safe-area-inset-bottom))',
        background: 'var(--app-glass-bg, rgba(255, 255, 255, 0.9))',
        backdropFilter: 'blur(14px) saturate(160%)',
        WebkitBackdropFilter: 'blur(14px) saturate(160%)',
        borderTop: '1px solid var(--app-border)',
      }}
    >
      <Button
        block
        loading={isPending}
        disabled={pendingCount > 0}
        onClick={onSubmit}
        style={{
          height: 44,
          fontSize: 15,
          fontWeight: 600,
          borderRadius: 'var(--radius-full)',
          border: 'none',
          color: 'var(--app-on-dark)',
          background: 'var(--app-info)',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
          maxWidth: 480,
          margin: '0 auto',
          display: 'block',
        }}
      >
        {pendingCount > 0
          ? `Chờ đồng bộ ${pendingCount} tệp...`
          : remaining > 0
            ? `Gửi kết quả · còn ${remaining} chưa chấm`
            : `Gửi kết quả (${ratedCount}/${totalCriteria} tiêu chí)`}
      </Button>
    </div>
  )
}

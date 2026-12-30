import { SendOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Button, Skeleton } from 'antd'
import { ErrorState } from '@/components/feedback/ErrorState'
import { PageContainer } from '@/components/layout/PageContainer'
import { TelegramGroupCard } from '@/features/notifications/components/TelegramGroupCard'
import { telegramGroupsQuery } from '@/features/notifications/hooks/telegram-groups.query'
import './telegram-groups.css'

/** Quản trị các nhóm Telegram nhận thông báo tự động. */
export function TelegramGroupsPage() {
  const { data, isPending, isFetching, refetch } = useQuery(telegramGroupsQuery)

  return (
    <PageContainer title="Nhóm Telegram">
      {isPending ? <Skeleton active /> : !data ? <ErrorState onRetry={() => void refetch()} /> : (
        <>
          {!data.some((group) => group.available) && (
            <div className="tg-notice" role="status">
              <span className="tg-card__icon tg-card__icon--off" aria-hidden><SendOutlined /></span>
              <div className="tg-notice__text">
                <strong>Bot Telegram đang tắt</strong>
                <span>Tin vào các nhóm đang tạm dừng, kết nối cũ vẫn được giữ. Nhờ người quản lý máy chủ bật bot rồi kiểm tra lại.</span>
              </div>
              <Button loading={isFetching} onClick={() => void refetch()}>Kiểm tra lại</Button>
            </div>
          )}
          <div className="tg-groups">
            {data.map((group) => <TelegramGroupCard key={group.purpose} group={group} />)}
          </div>
        </>
      )}
    </PageContainer>
  )
}

import { Flex, Spin } from 'antd'

export interface LoadingStateProps {
  tip?: string
}

export function LoadingState({ tip = 'Đang tải…' }: LoadingStateProps) {
  return (
    <Flex vertical align="center" justify="center" gap={12} style={{ minHeight: 240 }}>
      <Spin size="large" />
      <span style={{ color: 'var(--app-text-secondary)' }}>{tip}</span>
    </Flex>
  )
}

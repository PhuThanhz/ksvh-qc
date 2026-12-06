import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider as AntdConfig } from 'antd'
import antdVi from 'antd/locale/vi_VN'
import type { ReactNode } from 'react'
import { antdTheme } from '@/app/config/theme'

export interface AppProvidersProps {
  queryClient: QueryClient
  children: ReactNode
}

/** Gom provider toàn cục. MobileConfig được nạp lười riêng trong MobileShell để desktop không tải antd-mobile. */
export function AppProviders({ queryClient, children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AntdConfig locale={antdVi} theme={antdTheme}>
        <AntdApp>{children}</AntdApp>
      </AntdConfig>
    </QueryClientProvider>
  )
}

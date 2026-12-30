import '@/styles/fonts.css'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { setupSession } from '@/features/auth'
import { initPwa } from '@/lib/pwa/pwa'
import { createQueryClient } from '@/lib/query-client'
import { settleAppStyles } from '@/lib/settle-app-styles'
import '@/styles/global.css'
import '@/styles/theme-ambient.css'
import '@/styles/filter-bar.css'
import '@/styles/overlay.css'
import '@/styles/sheet-form.css'
import '@/styles/template-form.css'
import '@/styles/org-unit-form.css'
import '@/styles/steady.css'
import '@/styles/responsive.css'
import '@/styles/qc-workspace.css'
import '@/styles/qc-execution.css'
import '@/styles/qc-ios.css'
import '@/styles/qc-workbench.css'
import '@/styles/qc-kanban.css'
import '@/styles/qc-report.css'
import '@/styles/finding-action.css'
import '@/styles/print-report.css'
import '@/styles/notifications.css'
import '@/styles/wallpaper.css'
import '@/styles/quick-dock.css'

dayjs.locale('vi')

const queryClient = createQueryClient()
setupSession(queryClient)

// PWA: bắt sự kiện cài app; Service Worker chỉ đăng ký ở bản build (tránh can thiệp dev/HMR).
initPwa()

void settleAppStyles().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App queryClient={queryClient} />
    </StrictMode>,
  )
})

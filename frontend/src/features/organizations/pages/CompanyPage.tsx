import { Button } from 'antd'
import { useState } from 'react'
import { PageContainer } from '@/components/layout/PageContainer'
import { CompanyExcelActions } from '@/features/organizations/components/CompanyExcelActions'
import { CompanyTab } from '@/features/organizations/components/CompanyTab'
import { PERMISSIONS, ProtectedAction } from '@/permissions'

/** Danh mục công ty pháp nhân (docs/DOMAIN_SPEC.md §3). */
export function CompanyPage() {
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <PageContainer
      title="Công ty"
      headerExtra={<CompanyExcelActions />}
      extra={
        <ProtectedAction access={PERMISSIONS.ORGANIZATION.MANAGE}>
          <Button type="primary" onClick={() => setCreateOpen(true)}>
            Thêm công ty
          </Button>
        </ProtectedAction>
      }
    >
      <CompanyTab createOpen={createOpen} onCreateClose={() => setCreateOpen(false)} />
    </PageContainer>
  )
}


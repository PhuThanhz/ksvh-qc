import { Button } from 'antd'
import { useState } from 'react'
import { PageContainer } from '@/components/layout/PageContainer'
import { OrganizationExcelActions } from '@/features/organizations/components/OrganizationExcelActions'
import { OrgUnitTab } from '@/features/organizations/components/OrgUnitTab'
import { PERMISSIONS, ProtectedAction } from '@/permissions'

/** Danh mục 2: nhà hàng và phòng ban trong cùng một danh sách; loại chọn ngay trong form tạo. */
export function OrgUnitPage() {
  const [createOpen, setCreateOpen] = useState(false)
  return (
    <PageContainer
      title="Nhà hàng / Phòng ban"
      headerExtra={<OrganizationExcelActions />}
      extra={
        <ProtectedAction access={PERMISSIONS.ORGANIZATION.MANAGE}>
          <Button type="primary" onClick={() => setCreateOpen(true)}>Thêm mới</Button>
        </ProtectedAction>
      }
    >
      <OrgUnitTab createOpen={createOpen} onCreateClose={() => setCreateOpen(false)} />
    </PageContainer>
  )
}

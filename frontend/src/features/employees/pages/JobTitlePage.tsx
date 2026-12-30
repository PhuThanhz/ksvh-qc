import { Button, Flex } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { ActiveFilter } from '@/components/data-entry/ActiveFilter'
import { AdvancedFilter, type FilterTagItem } from '@/components/data-entry/AdvancedFilter'
import { useConfirm } from '@/components/feedback/useConfirm'
import { useNotify } from '@/components/feedback/useNotify'
import { PageContainer } from '@/components/layout/PageContainer'
import { JobTitleExcelActions } from '@/features/employees/components/JobTitleExcelActions'
import { JobTitleFormModal } from '@/features/employees/components/JobTitleFormModal'
import { JobTitleTable } from '@/features/employees/components/JobTitleTable'
import type { JobTitle } from '@/features/employees/employees.types'
import { useDeleteJobTitle, useJobTitles } from '@/features/employees/hooks/useJobTitles'
import { NEWEST_FIRST, useListParams } from '@/hooks/useListParams'
import { getErrorMessage } from '@/lib/http'
import { PERMISSIONS, ProtectedAction } from '@/permissions'

interface JobTitleFilters extends Record<string, unknown> {
  keyword?: string
  active?: boolean
}

/** Danh mục chức danh (docs/DOMAIN_SPEC.md §3, danh mục 3). */
export function JobTitlePage() {
  const { params, filters, setFilter, onTableChange, resetFilters, activeFilterCount } = useListParams<JobTitleFilters>(undefined, NEWEST_FIRST)
  const titles = useJobTitles(params)
  const remove = useDeleteJobTitle()
  const confirm = useConfirm()
  const notify = useNotify()
  const [editing, setEditing] = useState<{ open: boolean; jobTitle?: JobTitle }>({ open: false })

  const onSearch = useCallback((keyword: string) => setFilter('keyword', keyword || undefined), [setFilter])

  const activeTags = useMemo<FilterTagItem[]>(
    () =>
      filters.active === undefined
        ? []
        : [
            {
              key: 'active',
              label: `Trạng thái: ${filters.active ? 'Đang sử dụng' : 'Ngưng sử dụng'}`,
              onClose: () => setFilter('active', undefined),
            },
          ],
    [filters.active, setFilter],
  )

  const onDelete = async (t: JobTitle) => {
    const ok = await confirm({
      title: `Xoá chức danh "${t.name}"?`,
      content: 'Hành động này không thể hoàn tác.',
      okText: 'Xoá',
      danger: true,
    })
    if (!ok) return
    remove.mutate(t.id, {
      onSuccess: () => notify.success('Đã xoá chức danh'),
      onError: (err) => notify.error(getErrorMessage(err)),
    })
  }

  return (
    <PageContainer
      title="Chức danh"
      headerExtra={<JobTitleExcelActions />}
      extra={
        <ProtectedAction access={PERMISSIONS.EMPLOYEE.MANAGE}>
          <Button type="primary" onClick={() => setEditing({ open: true })}>
            Thêm chức danh
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <AdvancedFilter
          search={{ value: filters.keyword ?? '', placeholder: 'Tìm theo mã hoặc tên chức danh', onSearch }}
          activeCount={activeFilterCount}
          activeTags={activeTags}
          onReset={resetFilters}
        >
          <ActiveFilter
            value={filters.active}
            onChange={(v) => setFilter('active', v)}
            activeLabel="Đang sử dụng"
            inactiveLabel="Ngưng sử dụng"
          />
        </AdvancedFilter>
        <JobTitleTable
          data={titles.data}
          loading={titles.isLoading || titles.isPlaceholderData}
          error={titles.error}
          onRetry={() => void titles.refetch()}
          params={params}
          onParamsChange={onTableChange}
          onEdit={(jobTitle) => setEditing({ open: true, jobTitle })}
          onDelete={(t) => void onDelete(t)}
        />
      </Flex>
      <JobTitleFormModal open={editing.open} jobTitle={editing.jobTitle} onClose={() => setEditing({ open: false })} />
    </PageContainer>
  )
}

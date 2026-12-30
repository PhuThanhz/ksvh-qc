import { Button, Flex } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { AdvancedFilter, type FilterTagItem } from '@/components/data-entry/AdvancedFilter'
import { ActiveFilter } from '@/components/data-entry/ActiveFilter'
import { PageContainer } from '@/components/layout/PageContainer'
import { EmployeeDetailModal } from '@/features/employees/components/EmployeeDetailModal'
import { EmployeeFormModal } from '@/features/employees/components/EmployeeFormModal'
import { EmployeeTable } from '@/features/employees/components/EmployeeTable'
import { JobTitlePicker } from '@/features/employees/components/JobTitlePicker'
import type { Employee } from '@/features/employees/employees.types'
import { useDeleteEmployee, useEmployees } from '@/features/employees/hooks/useEmployees'
import { OrgUnitPicker } from '@/features/organizations'
import { useConfirm } from '@/hooks/useConfirm'
import { NEWEST_FIRST, useListParams } from '@/hooks/useListParams'
import { useNotify } from '@/hooks/useNotify'
import { PERMISSIONS, ProtectedAction } from '@/permissions'
import { EmployeeExcelActions } from '@/features/employees/components/EmployeeExcelActions'

interface EmployeeFilters extends Record<string, unknown> {
  keyword?: string
  orgUnitId?: number
  jobTitleId?: number
  active?: boolean
}

export function EmployeeListPage() {
  const { params, filters, setFilter, onTableChange, resetFilters, activeFilterCount } = useListParams<EmployeeFilters>(undefined, NEWEST_FIRST)
  const employees = useEmployees(params)
  const remove = useDeleteEmployee()
  const confirm = useConfirm()
  const notify = useNotify()

  const [editing, setEditing] = useState<{ open: boolean; employee?: Employee }>({ open: false })
  const [viewing, setViewing] = useState<Employee>()

  const onSearch = useCallback((keyword: string) => setFilter('keyword', keyword || undefined), [setFilter])

  const onDelete = useCallback(
    async (employee: Employee) => {
      const ok = await confirm({
        title: 'Xoá nhân viên',
        content: `Bạn có chắc chắn muốn xoá nhân viên "${employee.fullName}" (${employee.employeeCode})? Hành động này không thể hoàn tác.`,
        okText: 'Xoá',
        danger: true,
      })
      if (!ok) return
      try {
        await remove.mutateAsync(employee.id)
        notify.success(`Đã xoá nhân viên ${employee.fullName}`)
      } catch (err: unknown) {
        const msg = (err as { message?: string })?.message ?? 'Không thể xoá nhân viên'
        notify.error(msg)
      }
    },
    [confirm, notify, remove],
  )


  const activeTags = useMemo<FilterTagItem[]>(() => {
    const tags: FilterTagItem[] = []
    if (filters.keyword) {
      tags.push({ key: 'keyword', label: `Từ khoá: ${filters.keyword}`, onClose: () => setFilter('keyword', undefined) })
    }
    if (filters.orgUnitId) {
      tags.push({ key: 'orgUnitId', label: 'Đang lọc theo đơn vị', onClose: () => setFilter('orgUnitId', undefined) })
    }
    if (filters.jobTitleId) {
      tags.push({ key: 'jobTitleId', label: 'Đang lọc theo chức danh', onClose: () => setFilter('jobTitleId', undefined) })
    }
    if (filters.active !== undefined) {
      tags.push({
        key: 'active',
        label: filters.active ? 'Đang làm việc' : 'Nghỉ việc',
        onClose: () => setFilter('active', undefined),
      })
    }
    return tags
  }, [filters, setFilter])

  return (
    <PageContainer
      title="Hồ sơ nhân sự"
      headerExtra={<EmployeeExcelActions />}
      extra={
        <ProtectedAction access={PERMISSIONS.EMPLOYEE.MANAGE}>
          <Button type="primary" onClick={() => setEditing({ open: true })}>
            Thêm nhân viên
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <AdvancedFilter
          search={{ value: filters.keyword ?? '', placeholder: 'Tìm theo mã, họ tên, SĐT, email', onSearch }}
          activeCount={activeFilterCount}
          onReset={resetFilters}
          activeTags={activeTags}
        >
          <OrgUnitPicker
            style={{ minWidth: 240 }}
            value={filters.orgUnitId}
            onChange={(v) => setFilter('orgUnitId', v ?? undefined)}
            includeInactive
          />
          <JobTitlePicker
            style={{ minWidth: 200 }}
            placeholder="Chức danh"
            value={filters.jobTitleId}
            onChange={(v) => setFilter('jobTitleId', v ?? undefined)}
            includeInactive
          />
          <ActiveFilter
            value={filters.active}
            onChange={(v) => setFilter('active', v)}
            activeLabel="Đang làm việc"
            inactiveLabel="Nghỉ việc"
          />
        </AdvancedFilter>
        <EmployeeTable
          data={employees.data}
          loading={employees.isLoading || employees.isPlaceholderData}
          error={employees.error}
          onRetry={() => void employees.refetch()}
          params={params}
          onParamsChange={onTableChange}
          onView={setViewing}
          onEdit={(employee) => setEditing({ open: true, employee })}
          onDelete={onDelete}
        />
      </Flex>
      <EmployeeFormModal open={editing.open} employee={editing.employee} onClose={() => setEditing({ open: false })} />
      <EmployeeDetailModal
        open={Boolean(viewing)}
        employee={viewing}
        onClose={() => setViewing(undefined)}
        onEdit={(employee) => {
          setViewing(undefined)
          setEditing({ open: true, employee })
        }}
      />
    </PageContainer>
  )
}

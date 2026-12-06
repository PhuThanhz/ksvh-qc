import { HistoryOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { Flex } from 'antd'
import { useMemo, useState } from 'react'
import { AdvancedFilter } from '@/components/data-entry/AdvancedFilter'
import { ErrorState } from '@/components/feedback/ErrorState'
import { useConfirm } from '@/components/feedback/useConfirm'
import { useNotify } from '@/components/feedback/useNotify'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { RiskLevelCurrentTable } from '@/features/criteria/components/RiskLevelCurrentTable'
import { RiskLevelDetailModal } from '@/features/criteria/components/RiskLevelDetailModal'
import { RiskLevelFormModal } from '@/features/criteria/components/RiskLevelFormModal'
import { RiskLevelItemDrawer } from '@/features/criteria/components/RiskLevelItemDrawer'
import { RiskLevelVersionTable } from '@/features/criteria/components/RiskLevelVersionTable'
import type { RiskLevel, RiskLevelVersion } from '@/features/criteria/criteria.types'
import { useDeleteRiskLevelVersion, useRiskLevelVersions } from '@/features/criteria/hooks/useRiskConfig'
import { getErrorMessage } from '@/lib/http'
import { PERMISSIONS, usePermission } from '@/permissions'
import { formatDate } from '@/utils/format-date'

export interface RiskLevelSectionProps {
  createOpen?: boolean
  onCreateClose?: () => void
}

const EMPTY_LIST: readonly RiskLevelVersion[] = []

export function RiskLevelSection({ createOpen, onCreateClose }: RiskLevelSectionProps) {
  const notify = useNotify()
  const confirm = useConfirm()
  const { can } = usePermission()
  const editable = can(PERMISSIONS.CRITERIA.MANAGE)
  const versions = useRiskLevelVersions()
  const removeVersion = useDeleteRiskLevelVersion()

  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current')
  const [keyword, setKeyword] = useState('')
  const [viewingLevel, setViewingLevel] = useState<RiskLevel | null>(null)
  const [detailModal, setDetailModal] = useState<RiskLevelVersion | null>(null)
  const [formModal, setFormModal] = useState<{
    open: boolean
    source: readonly RiskLevel[]
    effectiveFrom?: string
  }>({ open: false, source: [] })

  const list = versions.data ?? EMPTY_LIST
  const currentVersion = list.find((v) => v.status === 'CURRENT') ?? list[0]
  const currentLevels = useMemo(() => currentVersion?.levels ?? [], [currentVersion])

  const activeForm = formModal.open
    ? formModal
    : createOpen
      ? {
          open: true,
          source: currentLevels,
          effectiveFrom: currentVersion?.status === 'SCHEDULED' ? currentVersion.effectiveFrom : undefined,
        }
      : { open: false, source: [], effectiveFrom: undefined }

  const handleCloseForm = () => {
    setFormModal({ open: false, source: [] })
    onCreateClose?.()
  }

  const handleEditVersion = (v: RiskLevelVersion) => {
    setFormModal({
      open: true,
      source: v.levels,
      effectiveFrom: v.status === 'SCHEDULED' ? v.effectiveFrom : undefined,
    })
  }

  const handleDeleteVersion = async (v: RiskLevelVersion) => {
    if (v.status !== 'SCHEDULED') {
      notify.warning(
        'Chỉ có thể xoá phiên bản ở trạng thái "Sắp áp dụng". Phiên bản đang áp dụng không thể xoá để đảm bảo tính toàn vẹn dữ liệu.',
      )
      return
    }
    const ok = await confirm({
      title: `Xoá phiên bản hiệu lực từ ${formatDate(v.effectiveFrom)}?`,
      content: 'Hành động này sẽ huỷ bỏ lịch áp dụng của phiên bản này.',
      okText: 'Xoá',
      danger: true,
    })
    if (!ok) return

    removeVersion.mutate(v.effectiveFrom, {
      onSuccess: () => notify.success('Đã xoá phiên bản thành công'),
      onError: (err) => notify.error(getErrorMessage(err)),
    })
  }

  const filteredLevels = useMemo(() => {
    if (!keyword.trim()) return currentLevels
    const q = keyword.trim().toLowerCase()
    return currentLevels.filter(
      (l) =>
        l.code.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        (l.action && l.action.toLowerCase().includes(q)),
    )
  }, [currentLevels, keyword])

  const filteredVersions = useMemo(() => {
    if (!keyword.trim()) return list
    const q = keyword.trim().toLowerCase()
    return list.filter(
      (v) =>
        formatDate(v.effectiveFrom).toLowerCase().includes(q) ||
        v.levels.some(
          (l) =>
            l.code.toLowerCase().includes(q) ||
            l.name.toLowerCase().includes(q) ||
            (l.action && l.action.toLowerCase().includes(q)),
        ) ||
        (v.updatedByName && v.updatedByName.toLowerCase().includes(q)),
    )
  }, [list, keyword])

  if (versions.error && !versions.data) {
    return <ErrorState onRetry={() => void versions.refetch()} />
  }

  return (
    <Flex vertical gap={16}>
      <AdvancedFilter
        search={{
          value: keyword,
          placeholder: 'Tìm theo mã mức (M1, M2, M3, M4), tên mức rủi ro hoặc hành động bắt buộc...',
          onSearch: setKeyword,
        }}
        activeCount={keyword.trim() ? 1 : 0}
        onReset={() => setKeyword('')}
      >
        {currentVersion && (
          <Flex wrap gap={8} align="center">
            <span className="app-stat-chip">
              Hiệu lực từ: <strong>{formatDate(currentVersion.effectiveFrom)}</strong>
            </span>
            <span className="app-stat-chip">
              Tổng số: <strong>{currentLevels.length}</strong> mức phân loại
            </span>
          </Flex>
        )}
      </AdvancedFilter>

      {list.length > 1 && (
        <ViewTabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'current' | 'history')}
          items={[
            {
              key: 'current',
              label: 'Thang phân loại rủi ro (M1 – M4)',
              icon: <SafetyCertificateOutlined />,
              count: currentLevels.length,
            },
            {
              key: 'history',
              label: 'Lịch sử thay đổi',
              icon: <HistoryOutlined />,
              count: list.length,
            },
          ]}
        />
      )}

      {activeTab === 'current' ? (
        <RiskLevelCurrentTable
          loading={versions.isLoading}
          currentVersion={currentVersion}
          levels={filteredLevels}
          onViewLevel={setViewingLevel}
          onEditVersion={handleEditVersion}
        />
      ) : (
        <RiskLevelVersionTable
          loading={versions.isLoading}
          dataSource={filteredVersions}
          onView={setDetailModal}
          onEdit={handleEditVersion}
          onDelete={(v) => void handleDeleteVersion(v)}
        />
      )}

      <RiskLevelItemDrawer
        level={viewingLevel}
        currentVersion={currentVersion}
        editable={editable}
        onClose={() => setViewingLevel(null)}
        onEditVersion={handleEditVersion}
      />

      <RiskLevelDetailModal
        open={Boolean(detailModal)}
        version={detailModal}
        editable={editable}
        onClose={() => setDetailModal(null)}
        onEdit={handleEditVersion}
      />

      <RiskLevelFormModal
        open={activeForm.open}
        source={activeForm.source}
        effectiveFrom={activeForm.effectiveFrom}
        onClose={handleCloseForm}
        onSaved={() => {
          handleCloseForm()
          void versions.refetch()
        }}
      />
    </Flex>
  )
}

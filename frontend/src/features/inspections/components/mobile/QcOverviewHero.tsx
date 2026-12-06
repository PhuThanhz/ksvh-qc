import { PlusOutlined, ThunderboltFilled } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

interface Props {
  fullName: string
  roleTitle: string
  /** Phiếu ưu tiên nhất của chuyên viên (đang chấm trước) – hiện nút "Chấm ngay". */
  firstTask?: InspectionResponse
  canPerform: boolean
  canCreateInspection: boolean
  onOpenCreate: () => void
}

/** Thẻ chào đầu trang Tổng quan: kính mờ bo lớn, chữ lớn, nút dạng viên thuốc (kiểu iOS). */
export function QcOverviewHero({ fullName, roleTitle, firstTask, canPerform, canCreateInspection, onOpenCreate }: Props) {
  const navigate = useNavigate()
  const [{ greeting, dateLabel }] = useState(() => {
    const hour = new Date().getHours()
    return {
      greeting: hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối',
      dateLabel: dayjs().format('dddd, DD/MM'),
    }
  })

  return (
    <section className="qc-hero">
      <div className="qc-hero__meta">
        <span className="qc-hero__chip">{roleTitle}</span>
        <span className="qc-hero__date">{dateLabel}</span>
      </div>

      <div className="qc-hero__greeting">{greeting},</div>
      <h1 className="qc-hero__name">{fullName}</h1>

      {(firstTask && canPerform) || canCreateInspection ? (
        <div className="qc-hero__actions">
          {firstTask && canPerform && (
            <button
              type="button"
              className="qc-pill-btn qc-pill-btn--light"
              onClick={() => navigate(`/qc/execute/${firstTask.id}`)}
            >
              <ThunderboltFilled style={{ color: '#f59e0b' }} />
              {firstTask.status === 'IN_PROGRESS' ? 'Chấm tiếp' : 'Bắt đầu chấm'}
            </button>
          )}
          {canCreateInspection && (
            <button type="button" className="qc-pill-btn qc-pill-btn--glass" onClick={onOpenCreate}>
              <PlusOutlined />
              Tạo phiếu
            </button>
          )}
        </div>
      ) : null}
    </section>
  )
}

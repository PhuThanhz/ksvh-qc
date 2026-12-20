import { Form } from 'antd'
import { type ChangeEvent, useEffect, useRef } from 'react'
import {
  FindingMeetingConcludeSection,
  FindingReviewFormSection,
} from '@/features/inspections/components/FindingAppealReviewSections'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FindingAppealFormSection } from '@/features/inspections/components/FindingAppealFormSection'
import {
  FindingRemediationSubmitSection,
  FindingVerifySection,
} from '@/features/inspections/components/FindingRemediationFormSections'
import {
  FINDING_ACTION_TITLES,
  type FindingActionType,
  useFindingActionSubmit,
} from '@/features/inspections/hooks/useFindingActionSubmit'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { usePhotoCapture } from '@/features/media'
import { useNotify } from '@/hooks/useNotify'

export type { FindingActionType }

interface Props {
  open: boolean
  action?: FindingActionType
  finding?: FindingResponse
  onClose: () => void
}

export function FindingActionModal({ open, action, finding, onClose }: Props) {
  const [form] = Form.useForm()
  const notify = useNotify()
  const photo = usePhotoCapture()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const currentUploadFieldRef = useRef<'appealEvidenceUrls' | 'remediationEvidenceUrls'>('remediationEvidenceUrls')

  const { onSubmit, isPending } = useFindingActionSubmit(finding, action, form, onClose)

  useEffect(() => {
    if (open) {
      form.resetFields()
      if (action === 'CONCLUDE_APPEAL') form.setFieldValue('conclusion', 'UPHELD')
      else if (action === 'SUBMIT_REVIEW') form.setFieldValue('verdict', 'FINDING_VALID')
      else if (action === 'VERIFY') form.setFieldValue('passed', true)
    }
  }, [open, action, finding, form])

  const onSelectFile = (field: 'appealEvidenceUrls' | 'remediationEvidenceUrls') => {
    currentUploadFieldRef.current = field
    fileInputRef.current?.click()
  }

  const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !finding) return
    try {
      const captured = await photo.process(file, [
        finding.restaurantName || 'Nhà hàng',
        finding.criterionCode || 'QC',
      ])
      if (captured) {
        const fieldName = currentUploadFieldRef.current
        const current = form.getFieldValue(fieldName) as string | undefined
        const next = current ? `${current}, ${captured.objectKey}` : captured.objectKey
        form.setFieldValue(fieldName, next)
        notify.success('Đã tải ảnh lên kho lưu trữ thành công')
      }
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <SheetModal
      open={open}
      title={action ? FINDING_ACTION_TITLES[action] : ''}
      okText={action === 'CONFIRM' ? 'Xác nhận' : 'Gửi'}
      onCancel={onClose}
      onOk={onSubmit}
      confirmLoading={isPending}
    >
      <SheetForm form={form} stacked>
        {action === 'CONFIRM' && (
          <FormSection>
            <p className="sheet-note">
              Cửa hàng đồng ý với lỗi <b>{finding?.criterionName}</b> và sẽ khắc phục, gửi bằng chứng trong vòng{' '}
              <b>{finding?.remediationDays} ngày</b>.
            </p>
          </FormSection>
        )}

        {action === 'APPEAL' && (
          <FindingAppealFormSection
            findingId={finding?.id}
            onSelectPhoto={() => onSelectFile('appealEvidenceUrls')}
            isPhotoProcessing={photo.step === 'processing' || photo.step === 'uploading'}
          />
        )}

        {action === 'SUBMIT_REVIEW' && <FindingReviewFormSection finding={finding} />}

        {action === 'CONCLUDE_APPEAL' && <FindingMeetingConcludeSection />}

        {action === 'SUBMIT_REMEDIATION' && (
          <FindingRemediationSubmitSection
            isPhotoProcessing={photo.step === 'processing' || photo.step === 'uploading'}
            onSelectPhoto={() => onSelectFile('remediationEvidenceUrls')}
          />
        )}

        {action === 'VERIFY' && <FindingVerifySection />}
      </SheetForm>
      <input type="file" ref={fileInputRef} onChange={onFileChange} style={{ display: 'none' }} accept="image/*" />
    </SheetModal>
  )
}

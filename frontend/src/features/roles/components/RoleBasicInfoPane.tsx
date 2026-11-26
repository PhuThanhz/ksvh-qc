import { Alert, Switch } from 'antd'
import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import type { Role } from '@/features/roles/roles.types'
import type { RoleFormValues } from '@/features/roles/schemas/role.schema'

export interface RoleBasicInfoPaneProps {
  control: Control<RoleFormValues>
  role?: Role
  selectedCount: number
  totalPermCount: number
  moduleCount: number
}

export function RoleBasicInfoPane({
  control,
  role,
  selectedCount,
  totalPermCount,
  moduleCount,
}: RoleBasicInfoPaneProps) {
  return (
    <div
      style={{
        padding: '20px 20px',
        borderRight: '1px solid #eef2f6',
        background: '#fafbfc',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} />
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', color: '#475569' }}>
          THÔNG TIN CƠ BẢN
        </span>
      </div>

      {role?.systemRole && (
        <Alert
          type="info"
          showIcon
          style={{ fontSize: 12 }}
          title="Vai trò gốc của hệ thống: không đổi mã, không xoá."
        />
      )}

      <div>
        <FormInput
          control={control}
          name="name"
          label="Tên vai trò"
          required
          autoFocus={!role}
          placeholder="VD: Giám sát KSVH"
          maxLength={100}
        />
        <FormInput
          control={control}
          name="code"
          label="Mã vai trò (Tự sinh theo tên)"
          required
          disabled={Boolean(role)}
          placeholder="Tự động sinh"
          maxLength={50}
        />
        <FormTextarea
          control={control}
          name="description"
          label="Mô tả nhiệm vụ"
          placeholder="Mô tả ngắn về phạm vi công việc của vai trò này..."
          maxLength={255}
          autoSize={{ minRows: 3, maxRows: 4 }}
        />
      </div>

      <div
        style={{
          padding: '12px 14px',
          borderRadius: 10,
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a' }} />
            Đang hoạt động
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>Có thể gán cho người dùng</div>
        </div>
        <Switch checked disabled />
      </div>

      <div style={{ marginTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb' }} />
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', color: '#475569' }}>
            TỔNG QUAN
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div
            style={{
              padding: '12px 10px',
              borderRadius: 10,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: '#2563eb', fontVariantNumeric: 'tabular-nums' }}>
              {selectedCount}
              <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>/{totalPermCount}</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>Quyền đã chọn</div>
          </div>
          <div
            style={{
              padding: '12px 10px',
              borderRadius: 10,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
              {moduleCount}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>Module hệ thống</div>
          </div>
        </div>
      </div>
    </div>
  )
}

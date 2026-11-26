import { IMPACT_LEVELS } from '@/features/criteria/criteria.types'

export interface ImpactLevelConfig {
  name: string
  shortDesc: string
  sla: string
  color: string
  bg: string
  border: string
  activeBg: string
  dotColor: string
}

export const IMPACT_CONFIG: Record<number, ImpactLevelConfig> = {
  1: {
    name: 'Mức 1 – Rất nhẹ',
    shortDesc: 'Theo dõi & nhắc nhở tại ca trực',
    sla: 'Xử lý trong ca trực',
    color: '#15803d',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    activeBg: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    dotColor: '#22c55e',
  },
  2: {
    name: 'Mức 2 – Nhẹ',
    shortDesc: 'Khắc phục có kế hoạch',
    sla: 'Thời hạn: 30 ngày',
    color: '#0369a1',
    bg: '#f0f9ff',
    border: '#bae6fd',
    activeBg: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
    dotColor: '#0ea5e9',
  },
  3: {
    name: 'Mức 3 – Trung bình',
    shortDesc: 'Khắc phục nhanh & phòng ngừa',
    sla: 'Thời hạn: 7 ngày',
    color: '#b45309',
    bg: '#fffbeb',
    border: '#fde68a',
    activeBg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
    dotColor: '#f59e0b',
  },
  4: {
    name: 'Mức 4 – Nặng (ATTP / PCCC)',
    shortDesc: 'Khắc phục khẩn cấp trong 24h & báo cáo',
    sla: 'Khẩn cấp trong 24 giờ',
    color: '#c2410c',
    bg: '#fff7ed',
    border: '#fed7aa',
    activeBg: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
    dotColor: '#f97316',
  },
  5: {
    name: 'Mức 5 – Nghiêm trọng',
    shortDesc: 'Đình chỉ hạng mục, lập biên bản tức thì',
    sla: 'Đình chỉ ngay lập tức',
    color: '#b91c1c',
    bg: '#fef2f2',
    border: '#fecaca',
    activeBg: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
    dotColor: '#ef4444',
  },
}

export const DEFAULT_IMPACT: ImpactLevelConfig = IMPACT_CONFIG[2]!

export function getImpactConfig(lvl?: number | null): ImpactLevelConfig {
  if (lvl && lvl in IMPACT_CONFIG) {
    return IMPACT_CONFIG[lvl]!
  }
  return DEFAULT_IMPACT
}

export const IMPACT_OPTIONS = IMPACT_LEVELS.map((v) => ({
  value: v,
  label: `${getImpactConfig(v).name} (${getImpactConfig(v).shortDesc})`,
}))

import type { QueryClient } from '@tanstack/react-query'
import type { RouteObject } from 'react-router'
import type { AccessRule } from '@/permissions/permissions'

/** Khoá icon menu; app/router/menu-icons.tsx ánh xạ sang icon thật (file routes không chứa JSX). */
export type MenuIconKey =
  | 'dashboard'
  | 'users'
  | 'organizations'
  | 'restaurants'
  | 'departments'
  | 'companies'
  | 'permissions'
  | 'roles'
  | 'employees'
  | 'jobTitles'
  | 'telegram'
  | 'criteriaGroups'
  | 'criteria'
  | 'templates'
  | 'riskLevels'
  | 'riskRules'
  | 'plans'
  | 'inspections'
  | 'findings'
  | 'riskProfiles'
  | 'reports'
  | 'auditLogs'
  | 'checkin'
  | 'home'

/** Nhóm menu sidebar; app/router/menu.tsx ánh xạ sang nhãn + icon. */
export type MenuGroupKey = 'operations' | 'catalog' | 'system'

/**
 * Metadata gắn vào route (handle):
 * - access: quyền cần để vào trang (ProtectedRoute kiểm tra cho mọi route khớp)
 * - menu: có mặt thì route hiện trong menu/tab, tự ẩn khi thiếu quyền
 * - preload: tải sẵn dữ liệu trang đầu lúc máy rảnh để mở trang không phải chờ (chỉ chạy khi đủ quyền)
 */
export interface RouteHandle {
  access?: AccessRule
  preload?: (qc: QueryClient) => Promise<unknown>
  menu?: { label: string; /** Nhãn ngắn cho thanh chuyển trang nhanh ở đáy */ short?: string; icon: MenuIconKey; group?: MenuGroupKey }
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** RouteObject của react-router nhưng `handle` có kiểu chặt (RouteHandle) thay vì any. */
export type AppRoute = DistributiveOmit<RouteObject, 'handle'> & { handle?: RouteHandle }

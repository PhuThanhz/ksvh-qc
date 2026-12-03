import { MODULE_LABEL, type PermissionInfo } from '@/features/roles/roles.types'

export type PermissionRow = PermissionInfo & {
  apiPath: string
  method: string
  isCustom?: boolean
}

export const METHOD_OPTIONS = [
  { value: 'GET', label: 'GET' },
  { value: 'POST', label: 'POST' },
  { value: 'PUT', label: 'PUT' },
  { value: 'PATCH', label: 'PATCH' },
  { value: 'DELETE', label: 'DELETE' },
]

export const MODULE_OPTIONS = Object.entries(MODULE_LABEL).map(([value, label]) => ({
  value,
  label: `${value.toUpperCase()} (${label})`,
}))

export const METHOD_COLOR: Record<string, string> = {
  GET: 'blue',
  POST: 'green',
  PUT: 'gold',
  PATCH: 'purple',
  DELETE: 'red',
}

export function deriveApiMeta(p: PermissionInfo & { apiPath?: string; method?: string }) {
  if (p.apiPath && p.method) {
    return { apiPath: p.apiPath, method: p.method }
  }
  const [mod, action] = p.code.split(':')
  const basePath = `/api/v1/${mod}s`
  if (action?.includes('read')) return { method: 'GET', apiPath: basePath }
  if (action?.includes('create') || action?.includes('upload') || action?.includes('perform')) {
    return { method: 'POST', apiPath: basePath }
  }
  if (action?.includes('delete') || action?.includes('cancel')) {
    return { method: 'DELETE', apiPath: `${basePath}/{id}` }
  }
  if (action?.includes('respond') || action?.includes('verify') || action?.includes('approve')) {
    return { method: 'PATCH', apiPath: `${basePath}/{id}/${action}` }
  }
  return { method: 'PUT', apiPath: `${basePath}/{id}` }
}

export function buildCustomPermissionCode(module: string, method: string): string {
  const actionSlug =
    method === 'GET' ? 'read' : method === 'POST' ? 'create' : method === 'DELETE' ? 'delete' : 'manage'
  return `${module}:${actionSlug}:${Date.now().toString().slice(-3)}`
}

export function getPermissionMethodMeta(code: string): { method: string; color: string; path: string } {
  const [mod, action] = code.split(':')
  const basePath = `/api/v1/${mod}s`
  if (action?.includes('read')) return { method: 'GET', color: '#16a34a', path: basePath }
  if (action?.includes('create') || action?.includes('upload') || action?.includes('perform')) {
    return { method: 'POST', color: '#2563eb', path: basePath }
  }
  if (action?.includes('delete') || action?.includes('cancel')) {
    return { method: 'DELETE', color: '#dc2626', path: `${basePath}/{id}` }
  }
  return { method: 'PUT', color: '#d97706', path: `${basePath}/{id}` }
}

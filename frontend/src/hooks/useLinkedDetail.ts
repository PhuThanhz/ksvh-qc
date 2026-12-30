import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Id của hồ sơ đang mở, giữ trên URL (vd ?finding=12) để link trong thông báo mở thẳng hồ sơ đó.
 * Trả về [id, setId]; setId(undefined) để đóng.
 */
export function useLinkedDetail(param: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = Number(searchParams.get(param))
  const id = Number.isSafeInteger(value) && value > 0 ? value : undefined
  const setId = useCallback((next?: number) => setSearchParams((prev) => {
    const query = new URLSearchParams(prev)
    if (next) query.set(param, String(next))
    else query.delete(param)
    return query
  }, { replace: true }), [param, setSearchParams])
  return [id, setId] as const
}

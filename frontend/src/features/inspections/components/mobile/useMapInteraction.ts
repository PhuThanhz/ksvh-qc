import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

/** Quản lý kéo thả tay, cuộn chuột thu phóng & đặt lại góc nhìn cho bản đồ tile. */
export function useMapInteraction(baseZoom: number) {
  const [zoomOffset, setZoomOffset] = useState(0)
  const [pan, setPan] = useState({ dx: 0, dy: 0 })
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const lastWheelRef = useRef(0)

  const zoom = Math.max(9, Math.min(19, baseZoom + zoomOffset))

  const applyZoom = useCallback(
    (delta: number) => {
      setZoomOffset((prev) => {
        const curZoom = Math.max(9, Math.min(19, baseZoom + prev))
        const nextZoom = Math.max(9, Math.min(19, curZoom + delta))
        if (nextZoom === curZoom) return prev
        const scale = nextZoom > curZoom ? 2 : 0.5
        setPan((p) => ({ dx: p.dx * scale, dy: p.dy * scale }))
        return prev + (nextZoom - curZoom)
      })
    },
    [baseZoom],
  )

  const resetView = () => {
    setZoomOffset(0)
    setPan({ dx: 0, dy: 0 })
  }

  useEffect(() => {
    const el = mapRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const now = Date.now()
      if (now - lastWheelRef.current < 140 || e.deltaY === 0) return
      lastWheelRef.current = now
      applyZoom(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [applyZoom])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origDx: pan.dx, origDy: pan.dy }
    setDragging(true)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d) return
    setPan({ dx: d.origDx + (e.clientX - d.startX), dy: d.origDy + (e.clientY - d.startY) })
  }

  const endDrag = () => {
    dragRef.current = null
    setDragging(false)
  }

  return {
    mapRef,
    zoom,
    pan,
    dragging,
    applyZoom,
    resetView,
    resetPan: () => setPan({ dx: 0, dy: 0 }),
    onPointerDown,
    onPointerMove,
    endDrag,
  }
}

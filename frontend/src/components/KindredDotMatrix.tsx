import { useEffect, useRef } from 'react'

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

const LEVELS = [0, 0.26, 0.52, 0.78, 1]

/**
 * Kindred-inspired LED scanline dot-matrix canvas.
 * Renders two organic dot-matrix relief clusters (left community donors,
 * right shelter hubs) with center quiet-zone masking, 5-step halftone
 * quantisation, ambient shimmer, and subtle 7fps scanline drift.
 */
export function KindredDotMatrix() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let canvas: HTMLCanvasElement | null = null
    try {
      canvas = document.createElement('canvas')
    } catch {
      return
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.setAttribute('aria-hidden', 'true')
    container.appendChild(canvas)

    const reducedMotion = prefersReducedMotion()
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let step = 7
    let rowStep = 14
    let radius = 3.2
    let frameId = 0
    let disposed = false

    const resize = () => {
      const rect = container.getBoundingClientRect()
      width = Math.max(Math.round(rect.width), 320)
      height = Math.max(Math.round(rect.height), 320)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas!.width = Math.round(width * dpr)
      canvas!.height = Math.round(height * dpr)
      canvas!.style.width = `${width}px`
      canvas!.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      step = Math.max(6, width / 195)
      rowStep = step * 2.05
      radius = step * 0.44
      cols = Math.ceil(width / step)
      rows = Math.ceil(height / rowStep)
    }

    resize()

    let resizeFrame = 0
    const handleResize = () => {
      if (disposed) return
      window.cancelAnimationFrame(resizeFrame)
      resizeFrame = window.requestAnimationFrame(resize)
    }
    window.addEventListener('resize', handleResize)

    const sampleCluster = (nx: number, ny: number, timeSec: number): number => {
      const isPortrait = height > width
      const bandY = isPortrait ? 0.68 : 0.52
      const reach = reducedMotion ? 0 : 0.022 * Math.sin((timeSec * Math.PI * 2) / 20)

      // Left cluster (community donors) & right cluster (shelter hubs) reaching inward
      const leftDx = (nx - (0.14 + reach)) / (isPortrait ? 0.32 : 0.25)
      const leftDy = (ny - bandY) / 0.26
      const leftDist = Math.hypot(leftDx, leftDy * 1.1)

      const rightDx = (nx - (0.86 - reach)) / (isPortrait ? 0.32 : 0.25)
      const rightDy = (ny - bandY) / 0.26
      const rightDist = Math.hypot(rightDx, rightDy * 1.1)

      const leftField = 1 - smoothstep(0.28, 1.05, leftDist)
      const rightField = 1 - smoothstep(0.28, 1.05, rightDist)

      // Organic contour ripples so the clusters feel like stippled relief terrain
      const ripple =
        0.16 * Math.sin(nx * 18 + ny * 9) +
        0.1 * Math.cos(nx * 31 - ny * 17)

      let v = Math.max(leftField, rightField) + ripple * Math.max(leftField, rightField)
      v = Math.max(0, Math.min(1, v))

      // Center fade so dots dissolve cleanly before touching the headline & CTA
      const cx = Math.abs(nx - 0.5)
      v *= smoothstep(0.05, 0.16, cx)

      // Elliptical quiet zone around center copy
      const ex = cx / (isPortrait ? 0.34 : 0.23)
      const ey = (ny - (isPortrait ? 0.34 : 0.41)) / 0.15
      v *= smoothstep(0.82, 1.25, Math.hypot(ex, ey))

      return v
    }

    const renderFrame = (timeMs: number) => {
      if (disposed) return
      const t = timeMs * 0.001
      const tick = Math.floor(t * 7)

      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#0d0d0d'

      for (let j = 0; j < rows; j++) {
        const py = (j + 0.5) * rowStep
        const ny = py / height
        const glitchShift =
          !reducedMotion && hash2D(j, tick) > 0.968
            ? Math.round((hash2D(j * 1.7, tick) - 0.5) * 6)
            : 0

        for (let i = 0; i < cols; i++) {
          const sampledI = i + glitchShift
          const px = (i + 0.5) * step
          const nx = (sampledI + 0.5) / cols

          let v = sampleCluster(nx, ny, t)
          if (v <= 0.04) continue

          if (!reducedMotion) {
            const seed = hash2D(i, j)
            v *= 0.84 + 0.16 * Math.sin(t * 3.0 + seed * 40)
          }

          // Quantise to Kindred's 5 discrete dot levels
          const idx = Math.min(4, Math.floor(v * 4.99))
          const level = LEVELS[idx]
          if (level === 0) continue

          const r = idx === 1 ? radius * 0.38 : radius * level
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (!reducedMotion && !document.hidden) {
        frameId = window.requestAnimationFrame(renderFrame)
      }
    }

    renderFrame(0)

    const handleVisibility = () => {
      if (!reducedMotion && !document.hidden && !disposed) {
        window.cancelAnimationFrame(frameId)
        frameId = window.requestAnimationFrame(renderFrame)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameId)
      window.cancelAnimationFrame(resizeFrame)
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', handleVisibility)
      if (canvas && canvas.parentNode === container) {
        container.removeChild(canvas)
      }
    }
  }, [])

  return <div ref={containerRef} className="kindred-dots" aria-hidden="true" />
}

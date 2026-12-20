import { useEffect, useRef } from 'react'

/**
 * Dot-matrix hands hero.
 *
 * Two hands reach toward each other, drawn every frame as an LED-style halftone.
 * A 2x2 photo sheet provides four hand poses; pose A (pointing) and pose B (open)
 * are rasterised into tiny luminance fields and glitch-dissolved dot by dot.
 */

const SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85'

const LOOP = 20
const LEVELS = [0, 0.26, 0.52, 0.78, 1]
const SRC = {
  LA: [0, 0.06, 0.47, 0.4],
  RA: [0.53, 0.06, 0.47, 0.4],
  LB: [0, 0.55, 0.47, 0.4],
  RB: [0.53, 0.55, 0.47, 0.4],
} as const

type Rect = readonly [number, number, number, number]
type Tile = HTMLCanvasElement

function fract(value: number): number {
  return value - Math.floor(value)
}

function hash(a: number, b: number): number {
  return fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453)
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value))
}

function smooth(edge0: number, edge1: number, value: number): number {
  const x = clamp((value - edge0) / (edge1 - edge0))
  return x * x * (3 - 2 * x)
}

function mixAt(t: number, on: number, off: number, duration: number): number {
  return smooth(on, on + duration, t) * (1 - smooth(off, off + duration, t))
}

function createTile(image: HTMLImageElement, rect: Rect): Tile {
  const sourceWidth = image.naturalWidth * rect[2]
  const sourceHeight = image.naturalHeight * rect[3]
  const width = 420
  const height = Math.max(1, Math.round((width * sourceHeight) / sourceWidth))
  const tile = document.createElement('canvas')
  tile.width = width
  tile.height = height

  const context = tile.getContext('2d')
  if (!context) {
    return tile
  }

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    image.naturalWidth * rect[0],
    image.naturalHeight * rect[1],
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  )

  return tile
}

function makeField(width: number, height: number): HTMLCanvasElement {
  const field = document.createElement('canvas')
  field.width = Math.max(1, width)
  field.height = Math.max(1, height)
  field.getContext('2d', { willReadFrequently: true })
  return field
}

export function DotMatrixHands() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const context = canvas.getContext('2d')
    if (!context) {
      return
    }

    let disposed = false
    let frameId = 0
    let tiles: Record<keyof typeof SRC, Tile> | null = null
    let fieldA: HTMLCanvasElement | null = null
    let fieldB: HTMLCanvasElement | null = null
    let fieldAContext: CanvasRenderingContext2D | null = null
    let fieldBContext: CanvasRenderingContext2D | null = null
    let dataA: Uint8ClampedArray | null = null
    let dataB: Uint8ClampedArray | null = null
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let step = 7
    let rowStep = 14
    let baseRadius = 3
    let seeds: Float32Array = new Float32Array(0)

    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.decoding = 'async'

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))

      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      step = Math.max(5, width / 205)
      rowStep = step * 2.05
      cols = Math.ceil(width / step)
      rows = Math.ceil(height / rowStep)
      baseRadius = step * 0.46

      seeds = new Float32Array(cols * rows)
      for (let j = 0; j < rows; j += 1) {
        for (let i = 0; i < cols; i += 1) {
          seeds[j * cols + i] = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7)
        }
      }

      fieldA = makeField(cols, rows)
      fieldB = makeField(cols, rows)
      fieldAContext = fieldA.getContext('2d', { willReadFrequently: true })
      fieldBContext = fieldB.getContext('2d', { willReadFrequently: true })
      dataA = null
      dataB = null
    }

    const drawHands = (
      target: CanvasRenderingContext2D,
      leftTile: Tile,
      rightTile: Tile,
      t: number,
      portrait: boolean,
    ) => {
      target.setTransform(cols / width, 0, 0, rows / height, 0, 0)
      target.fillStyle = '#ffffff'
      target.fillRect(0, 0, width, height)

      const handWidth = width * (portrait ? 0.66 : 0.53)
      const handHeight = handWidth * ((0.4 * 1520) / (0.47 * 2688))
      const centerY = height * (portrait ? 0.66 : 0.54)

      const drawOne = (tile: Tile, left: boolean) => {
        const phase = left ? 0 : Math.PI
        const angle = (2 * Math.PI * t) / LOOP + phase
        const reach = (0.035 * Math.sin(angle) + 0.012 * Math.sin(2 * angle + 1.3)) * width
        const scale = 1 + 0.07 * Math.sin(angle + 0.9)
        const rotation = (left ? 1 : -1) * 0.045 * Math.sin(angle + 2.1)
        const x = left ? reach - width * 0.045 : width - handWidth + width * 0.045 - reach
        const pivotX = left ? 0 : width

        target.save()
        target.translate(pivotX, centerY)
        target.rotate(rotation)
        target.scale(scale, scale)
        target.translate(-pivotX, -centerY)
        target.drawImage(tile, x, centerY - handHeight / 2, handWidth, handHeight)
        target.restore()
      }

      drawOne(leftTile, true)
      drawOne(rightTile, false)
    }

    const readField = (fieldContext: CanvasRenderingContext2D): Uint8ClampedArray =>
      fieldContext.getImageData(0, 0, cols, rows).data

    const render = (time: number) => {
      if (disposed || !tiles || !fieldAContext || !fieldBContext || !fieldA || !fieldB) {
        return
      }

      const t = ((time % LOOP) + LOOP) % LOOP
      const portrait = height > width
      const tick = Math.floor(t * 7)
      const mL = mixAt(t, 6.2, 14.6, 1.6)
      const mR = mixAt(t, 2.4, 10.4, 1.6)

      drawHands(fieldAContext, tiles.LA, tiles.RA, t, portrait)
      drawHands(fieldBContext, tiles.LB, tiles.RB, t, portrait)

      dataA = readField(fieldAContext)
      dataB = readField(fieldBContext)

      context.clearRect(0, 0, width, height)
      context.fillStyle = '#0d0d0d'

      for (let j = 0; j < rows; j += 1) {
        const glitch = hash(j, tick) > 0.965
        const shift = glitch ? Math.round((hash(tick, j) - 0.5) * 8) : 0

        for (let i = 0; i < cols; i += 1) {
          const sampleIndex = Math.min(cols - 1, Math.max(0, i - shift))
          const seed = seeds[j * cols + i]
          const mid = i < cols / 2 ? mL : mR
          const useB = seed < mid
          const data = useB ? dataB : dataA
          if (!data) continue

          const pixel = (j * cols + sampleIndex) * 4
          const lum = data[pixel] / 255
          let v = clamp((1 - lum - 0.16) / 0.42)

          v *= 0.86 + 0.14 * Math.sin(t * 3.2 + seed * 40)

          const cx = Math.abs((i + 0.5) / cols - 0.5)
          v *= smooth(0.035, 0.11, cx)

          const ex = cx / (portrait ? 0.44 : 0.2)
          const ey =
            (((j + 0.5) * rowStep) / height - (portrait ? 0.33 : 0.385)) / 0.085
          v *= smooth(0.85, 1.25, Math.hypot(ex, ey))

          if (mid > 0.001 && mid < 0.999 && Math.abs(seed - mid) < 0.12) {
            v *= Math.abs(seed - mid) / 0.12
            if (hash(i + tick, j) <= 0.4) {
              v *= 0.3
            }
          }

          if (v <= 0) continue

          let level = 0
          for (const candidate of LEVELS) {
            if (v >= candidate - 0.13) {
              level = candidate
            }
          }

          if (level === 0) continue

          const radius = baseRadius * (level === 0.26 ? 0.38 : level)
          context.beginPath()
          context.arc((i + 0.5) * step, (j + 0.5) * rowStep, radius, 0, Math.PI * 2)
          context.fill()
        }
      }
    }

    let start = 0
    const loop = (now: number) => {
      if (disposed) return
      if (start === 0) start = now
      render((now - start) / 1000)
      frameId = window.requestAnimationFrame(loop)
    }

    const begin = () => {
      if (disposed) return
      resize()
      start = 0
      cancelAnimationFrame(frameId)
      frameId = window.requestAnimationFrame(loop)
    }

    image.addEventListener('load', () => {
      if (disposed) return
      try {
        tiles = {
          LA: createTile(image, SRC.LA),
          RA: createTile(image, SRC.RA),
          LB: createTile(image, SRC.LB),
          RB: createTile(image, SRC.RB),
        }
      } catch {
        return
      }
      begin()
    })
    image.src = SHEET_URL

    let resizeFrame = 0
    const handleResize = () => {
      if (disposed) return
      cancelAnimationFrame(resizeFrame)
      resizeFrame = window.requestAnimationFrame(() => {
        if (!tiles) return
        resize()
        start = 0
      })
    }

    window.addEventListener('resize', handleResize)

    // Exposed for deterministic capture and debugging.
    ;(window as unknown as { __render?: (t: number) => void }).__render = (t: number) =>
      render(t)

    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      cancelAnimationFrame(resizeFrame)
      window.removeEventListener('resize', handleResize)
      delete (window as unknown as { __render?: (t: number) => void }).__render
    }
  }, [])

  return <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
}

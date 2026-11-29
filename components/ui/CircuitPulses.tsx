'use client'

import { useEffect, useRef } from 'react'
import { motion, type MotionValue } from 'framer-motion'
import { PULSE_TRACES } from './circuitTraces'

// Sparks of light that run along traces of the hero's circuit backdrop. They're drawn on a
// canvas laid over the backdrop in the same coordinates, so each tail can be a true gradient
// that fades smoothly from the head and still bends with the trace. Each trace sends one now
// and then at its own rhythm, so only a couple are moving at once. globals.css keeps them
// clear of the text, and with reduced motion nothing is drawn.

const TAIL = 56 // tail length, in circuit units (the drawing is 1600 x 900)
const TAIL_WIDTH = 1.6
const HEAD_RADIUS = 1.5
const GLOW_RADIUS = 7
const SPEED = 210 // circuit units per second
// A trip takes between these many seconds, so short traces don't flicker and long ones don't drag.
const MIN_TRIP = 0.9
const MAX_TRIP = 2.4
const TRAVEL = 0.2 // share of each cycle spent travelling; the rest is a pause

type Point = { x: number; y: number }

// Each route as its corner points, the distance along it at each corner, and its timing.
const ROUTES = PULSE_TRACES.map(({ d }, i) => {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
  const points: Point[] = []
  for (let k = 0; k + 1 < nums.length; k += 2) points.push({ x: nums[k], y: nums[k + 1] })
  const at = [0]
  for (let k = 1; k < points.length; k++) {
    at.push(at[k - 1] + Math.hypot(points[k].x - points[k - 1].x, points[k].y - points[k - 1].y))
  }
  const length = at[at.length - 1]
  const trip = Math.min(MAX_TRIP, Math.max(MIN_TRIP, length / SPEED))
  // Rests vary between traces (golden-ratio steps), which keeps the sparks out of step.
  const jitter = 0.8 + ((i * 0.618) % 1) * 0.6
  const cycle = (trip / TRAVEL) * jitter
  const offset = ((i * 0.382) % 1) * cycle
  return { points, at, length, trip, cycle, offset }
})

type Route = (typeof ROUTES)[number]

// The point at a given distance along a route.
function pointAt(route: Route, s: number): Point {
  const { points, at } = route
  let k = 1
  while (k < at.length - 1 && at[k] < s) k++
  const t = (s - at[k - 1]) / (at[k] - at[k - 1] || 1)
  return { x: points[k - 1].x + (points[k].x - points[k - 1].x) * t, y: points[k - 1].y + (points[k].y - points[k - 1].y) * t }
}

// How bright the tail is, from its far end (0) to the head (1): it eases in, so most of
// the light sits near the head and the end of the tail melts away.
function tailAlpha(t: number) {
  return Math.max(0, Math.min(1, t)) ** 1.8 * 0.9
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '')
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export default function CircuitPulses({ paused, opacity }: { paused: boolean; opacity: MotionValue<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Colours come from the theme, and are read again whenever it switches.
    let spark: [number, number, number] = [216, 183, 94]
    let head: [number, number, number] = [255, 255, 255]
    const readColours = () => {
      const css = getComputedStyle(document.documentElement)
      spark = hexToRgb(css.getPropertyValue('--primary') || '#d8b75e')
      const text = hexToRgb(css.getPropertyValue('--foreground') || '#f3ecd9')
      // The head runs hot: the accent pulled toward the text colour.
      head = spark.map((c, k) => Math.round(c * 0.55 + text[k] * 0.45)) as [number, number, number]
    }
    readColours()
    const themeWatch = new MutationObserver(readColours)
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    // Keep the canvas sharp and mapped like the backdrop's preserveAspectRatio="xMidYMid slice".
    let scale = 1
    let dx = 0
    let dy = 0
    const fit = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      scale = Math.max(w / 1600, h / 900)
      dx = (w - 1600 * scale) / 2
      dy = (h - 900 * scale) / 2
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * dx, dpr * dy)
    }
    fit()
    const resizeWatch = new ResizeObserver(fit)
    resizeWatch.observe(canvas)

    const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

    let frame = 0
    const draw = (now: number) => {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.restore()

      const seconds = now / 1000
      for (const route of ROUTES) {
        const phase = ((seconds + route.offset) % route.cycle) / route.cycle
        if (phase >= TRAVEL) continue
        // The head runs from the start of the trace until the whole tail has left the end.
        const headAt = (phase / TRAVEL) * (route.length + TAIL)
        const tailAt = headAt - TAIL

        // Tail: each straight piece between corners gets its own gradient, matched at the
        // corners, so the fade is continuous from the head back to nothing.
        ctx.lineWidth = TAIL_WIDTH
        ctx.lineCap = 'butt'
        for (let k = 1; k < route.points.length; k++) {
          const from = Math.max(tailAt, route.at[k - 1])
          const to = Math.min(headAt, route.at[k])
          if (to <= from) continue
          const a = pointAt(route, from)
          const b = pointAt(route, to)
          const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
          for (let stop = 0; stop <= 6; stop++) {
            const s = from + ((to - from) * stop) / 6
            gradient.addColorStop(stop / 6, rgba(spark, tailAlpha((s - tailAt) / TAIL)))
          }
          ctx.strokeStyle = gradient
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }

        // Head: a hot point with a soft glow, only while it's on the trace.
        if (headAt <= route.length) {
          const p = pointAt(route, headAt)
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, GLOW_RADIUS)
          glow.addColorStop(0, rgba(spark, 0.45))
          glow.addColorStop(1, rgba(spark, 0))
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(p.x, p.y, GLOW_RADIUS, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = rgba(head, 1)
          ctx.beginPath()
          ctx.arc(p.x, p.y, HEAD_RADIUS, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      themeWatch.disconnect()
      resizeWatch.disconnect()
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.restore()
    }
  }, [paused])

  return (
    <motion.canvas
      ref={canvasRef}
      aria-hidden
      className="circuit-pulses absolute inset-0 w-full h-full"
      style={{ opacity }}
    />
  )
}

import { useEffect, useRef } from "react"
import type { RefObject } from "react"

const goldenAngle = Math.PI * (3 - Math.sqrt(5))
const colors = ["#237fbd", "#0895b1", "#3977ca", "#138fb6"]

function createSphere(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - 2 * (index + 0.5) / count
    const ring = Math.sqrt(1 - y * y)
    const longitude = index * goldenAngle

    return { x: Math.cos(longitude) * ring, y, z: Math.sin(longitude) * ring, color: colors[index % colors.length] }
  })
}

export function HeroParticleField({ hero, paused }: { hero: RefObject<HTMLElement | null>; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rotation = useRef(0)

  useEffect(() => {
    const section = hero.current
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!section || !canvas || !context) return

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)")
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)")
    let width = 0
    let height = 0
    let sphere = createSphere(420)
    let visible = false
    let frame = 0
    let previous = 0
    let pointer: { x: number; y: number } | null = null
    let pointerInside = false
    let influence = 0

    function draw() {
      if (!context) return
      const angle = rotation.current
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const roll = -0.24 + Math.sin(angle) * 0.12
      const rollCos = Math.cos(roll)
      const rollSin = Math.sin(roll)
      const radiusX = width * 0.58
      const radiusY = height * 0.66
      const reach = Math.min(155, width * 0.25)
      const centerX = width * 0.5
      const centerY = height * 0.53
      context.clearRect(0, 0, width, height)
      context.lineCap = "round"

      for (const point of sphere) {
        const x = point.x * cos - point.z * sin
        const z = point.x * sin + point.z * cos
        const projectedX = x * rollCos - point.y * rollSin
        const projectedY = x * rollSin + point.y * rollCos
        const front = (1 + z) / 2
        const scale = 0.89 + front * 0.21
        let screenX = centerX + projectedX * radiusX * scale
        let screenY = centerY + projectedY * radiusY * scale
        let strength = 0

        if (pointer && influence > 0.005) {
          const dx = screenX - pointer.x
          const dy = screenY - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < reach) {
            strength = (1 - distance / reach) ** 1.7 * influence
            const push = strength * (14 + 24 * front) / Math.max(13, distance)
            screenX += (dx - dy * 0.28) * push
            screenY += (dy + dx * 0.28) * push
          }
        }

        const tangentX = (-z * rollCos * scale + projectedX * x * 0.105) * radiusX
        const tangentY = (-z * rollSin * scale + projectedY * x * 0.105) * radiusY
        const direction = Math.atan2(tangentY, tangentX) + projectedY * 0.9
        const length = 0.75 + front * 2.8 + strength * 3
        const behindText = Math.abs(screenX - centerX) < Math.min(450, width * 0.39) &&
          Math.abs(screenY - centerY) < height * 0.29
        context.globalAlpha = (0.18 + front * 0.46) * (behindText ? 0.32 : 1)
        context.lineWidth = 0.7 + front * 0.9
        context.strokeStyle = point.color
        context.beginPath()
        context.moveTo(screenX, screenY)
        context.lineTo(screenX + Math.cos(direction) * length, screenY + Math.sin(direction) * length)
        context.stroke()
      }
    }

    function schedule() {
      if (!frame && visible && !paused && motion.matches && !document.hidden) {
        frame = requestAnimationFrame(tick)
      }
    }

    function tick(now: number) {
      frame = 0
      const elapsed = previous ? Math.min(now - previous, 34) : 0
      previous = now
      rotation.current = (rotation.current + elapsed * 0.00019) % (Math.PI * 2)
      const target = pointerInside ? 1 : 0
      influence += (target - influence) * (1 - Math.exp(-elapsed / 135))
      if (!pointerInside && influence < 0.005) pointer = null
      draw()
      schedule()
    }

    function syncPlayback() {
      cancelAnimationFrame(frame)
      frame = 0
      previous = 0
      if (visible && !document.hidden) schedule()
    }

    function resize() {
      if (!canvas || !context) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6)
      canvas.width = Math.ceil(width * dpr)
      canvas.height = Math.ceil(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      sphere = createSphere(width < 640 ? 230 : 480)
      draw()
    }

    function track(event: PointerEvent) {
      if (paused || !motion.matches || !mouse.matches || event.pointerType !== "mouse" || !section) return
      const bounds = section.getBoundingClientRect()
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
      pointerInside = true
    }

    const leave = () => { pointerInside = false }
    const size = new ResizeObserver(resize)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncPlayback()
    })

    resize()
    size.observe(canvas)
    visibility.observe(section)
    section.addEventListener("pointermove", track, { passive: true })
    section.addEventListener("pointerleave", leave)
    section.addEventListener("pointercancel", leave)
    motion.addEventListener("change", syncPlayback)
    document.addEventListener("visibilitychange", syncPlayback)

    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      visibility.disconnect()
      section.removeEventListener("pointermove", track)
      section.removeEventListener("pointerleave", leave)
      section.removeEventListener("pointercancel", leave)
      motion.removeEventListener("change", syncPlayback)
      document.removeEventListener("visibilitychange", syncPlayback)
    }
  }, [hero, paused])

  return <canvas ref={canvasRef} className="career-hero-particles" aria-hidden="true" />
}

import { useState } from "react"

const lenses = [
  { id: "career-glass-orb", width: 56, height: 56, depth: 12, scale: 0.42 },
  { id: "career-glass-pill", width: 360, height: 52, depth: 9, scale: 0.38 },
  { id: "career-glass-wide", width: 840, height: 56, depth: 9, scale: 0.38 },
]

function makeLensMap(width: number, height: number, depth: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) return null

  const map = context.createImageData(width, height)
  const radius = height / 2
  const horizontalScale = height / width
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4
      const px = x + 0.5
      const dx = px - Math.max(radius, Math.min(width - radius, px))
      const dy = y + 0.5 - radius
      const distance = Math.hypot(dx, dy)
      const rim = Math.max(0, Math.min(1, (distance - radius + depth) / depth))
      // Neutral red and green leave the centre intact. At the rim, sample toward the centre.
      const bend = 119 * rim ** 1.55 / (distance || 1)
      map.data[offset] = 128 - dx * bend * horizontalScale
      map.data[offset + 1] = 128 - dy * bend
      map.data[offset + 2] = 128
      map.data[offset + 3] = 255
    }
  }

  context.putImageData(map, 0, 0)
  return canvas.toDataURL()
}

export function CareerGlassFilters() {
  const [maps] = useState(() => {
    // Some engines parse the SVG backdrop syntax but do not draw it. CSS supplies their blur.
    if (typeof window === "undefined" || !navigator.userAgent.includes("Chrome/") ||
      !CSS.supports("backdrop-filter", 'url("#career-glass-orb")')) return []

    const textures = lenses.map(({ width, height, depth }) => makeLensMap(width, height, depth))
    return textures.every(texture => texture !== null) ? textures : []
  })

  if (!maps.length) return null

  return (
    <svg className="career-glass-filters pointer-events-none absolute size-0" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {lenses.map(({ id, scale, width, height }, index) => (
          <filter key={id} id={id} x="0%" y="0%" width="100%" height="100%" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation={`${0.6 / width} ${0.6 / height}`} result="softBackdrop" />
            <feImage href={maps[index]} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="lens" />
            <feDisplacementMap in="softBackdrop" in2="lens" scale={scale} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        ))}
      </defs>
    </svg>
  )
}

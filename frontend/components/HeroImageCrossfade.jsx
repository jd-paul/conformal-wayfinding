"use client"

import Image from "next/image"
import { useEffect, useState } from "react"

// First entry is what the user sees on load; the rest crossfade in on a cycle.
const HERO_IMAGES = [
  "/landing/ui-container.png",
  "/landing/analog-liquid-v5.png",
  "/landing/analog-liquid-v4.png",
  "/landing/analog-liquid-v3.png",
  "/landing/analog-liquid-v2.png",
]

const DISPLAY_MS = 4500
const FADE_MS = 1600

export default function HeroImageCrossfade() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setActive((i) => (i + 1) % HERO_IMAGES.length)
    }, DISPLAY_MS)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden border border-border shadow-2xl">
      {HERO_IMAGES.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt={i === 0 ? "First Opinion health navigation companion" : ""}
          aria-hidden={i !== 0}
          fill
          priority={i === 0}
          sizes="(min-width: 1024px) 80vw, 100vw"
          className={`object-cover transition-opacity ease-in-out ${
            i === active ? "opacity-100" : "opacity-0"
          }`}
          style={{ transitionDuration: `${FADE_MS}ms` }}
        />
      ))}
    </div>
  )
}

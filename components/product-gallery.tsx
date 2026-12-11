"use client"

import { useCallback, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { ProductImage } from "@/components/product-card"
import { cn } from "@/lib/utils"

/** Product photo slideshow: swipe on phones, arrows and thumbnails on bigger screens. */
export function ProductGallery({ photos, name }: { photos: string[]; name: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const slides = photos.length ? photos : [""]
  const many = slides.length > 1

  const go = useCallback(
    (i: number) => {
      const el = track.current
      if (!el) return
      const next = (i + slides.length) % slides.length
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" })
      setIndex(next)
    },
    [slides.length]
  )

  return (
    <div
      className="space-y-3"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1)
        if (e.key === "ArrowLeft") go(index - 1)
      }}
    >
      <div className="group relative aspect-square overflow-hidden rounded-[2rem] bg-brand-50 ring-1 ring-black/5">
        <div
          ref={track}
          tabIndex={many ? 0 : -1}
          aria-roledescription="carousel"
          aria-label={`Photos of ${name}`}
          onScroll={(e) => {
            const el = e.currentTarget
            const i = Math.round(el.scrollLeft / el.clientWidth)
            if (i !== index) setIndex(i)
          }}
          className="flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((src, i) => (
            <div
              key={`${src}-${i}`}
              className="relative h-full w-full shrink-0 snap-center"
              aria-roledescription="slide"
              aria-label={`Photo ${i + 1} of ${slides.length}`}
            >
              <ProductImage
                src={src}
                alt={i === 0 ? name : `${name}, photo ${i + 1}`}
                sizes="(max-width: 768px) 100vw, 560px"
                priority={i === 0}
              />
            </div>
          ))}
        </div>

        {many ? (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-brand-900 shadow-md transition hover:bg-white sm:flex sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-brand-900 shadow-md transition hover:bg-white sm:flex sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRight className="size-5" />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === index}
                  className={cn("h-2 rounded-full transition-all", i === index ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white/90")}
                />
              ))}
            </div>
            <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white">
              {index + 1} / {slides.length}
            </span>
          </>
        ) : null}
      </div>

      {many ? (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {slides.map((src, i) => (
            <button
              key={`thumb-${src}-${i}`}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}`}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-xl bg-brand-50 ring-2 transition sm:size-20",
                i === index ? "ring-brand-600" : "ring-transparent opacity-70 hover:opacity-100"
              )}
            >
              <ProductImage src={src} alt="" sizes="80px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

type Photo = { src: string; caption: string }

// Full-screen view of one trip's photos. Arrow keys or a swipe move between them,
// and Escape, the close button or a click outside the photo closes it. It renders
// into <body> so no transformed ancestor can pin it inside a section.
export default function Lightbox({
  photos,
  index,
  title,
  onClose,
  onStep,
}: {
  photos: Photo[]
  index: number | null
  title: string
  onClose: () => void
  onStep: (delta: number) => void
}) {
  const open = index !== null
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const swipeStart = useRef<number | null>(null)
  const [direction, setDirection] = useState(1)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const step = (delta: number) => {
    setDirection(delta)
    onStep(delta)
  }

  // While open: the page behind stops scrolling, focus moves in, and comes back on close.
  useEffect(() => {
    if (!open) return
    const returnFocus = document.activeElement as HTMLElement | null
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      root.style.overflow = overflow
      returnFocus?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Tab') {
        // Keep Tab cycling through the dialog's own buttons.
        const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
        if (!buttons.length) return
        const at = buttons.indexOf(document.activeElement as HTMLElement)
        const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length
        e.preventDefault()
        buttons[next].focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!mounted) return null
  const photo = open ? photos[index] : null
  const many = photos.length > 1

  return createPortal(
    <AnimatePresence>
      {open && photo && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${title}, photo ${index + 1} of ${photos.length}`}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <div className="absolute top-0 inset-x-0 flex items-center justify-between px-4 sm:px-6 h-16 text-white/80">
            <p className="font-mono text-sm uppercase tracking-widest">
              {title}
              <span className="ml-3 tabular-nums text-white/50">
                {index + 1} / {photos.length}
              </span>
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close photos"
              className="p-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="relative w-[92vw] h-[74vh] sm:w-[84vw] sm:h-[80vh] touch-pan-y select-none"
            onPointerDown={(e) => {
              swipeStart.current = e.clientX
            }}
            onPointerUp={(e) => {
              if (swipeStart.current === null || !many) return
              const dx = e.clientX - swipeStart.current
              swipeStart.current = null
              if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
            }}
            onClick={(e) => {
              // A click on the empty space around a photo closes, like the backdrop.
              if ((e.target as HTMLElement).tagName !== 'IMG') onClose()
            }}
          >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={photo.src}
                className="absolute inset-0"
                custom={direction}
                initial={{ opacity: 0, x: direction * 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -40 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src={photo.src}
                  alt={photo.caption || title}
                  fill
                  sizes="(max-width: 640px) 92vw, 84vw"
                  className="object-contain"
                  draggable={false}
                  priority
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {many && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/40 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/40 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

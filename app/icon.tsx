import { ImageResponse } from 'next/og'
import { DOT_PATH, LETTER_A_PATH, MARK_COLORS } from '@/components/brandMark'

// The favicon: the logo's "a." on a rounded navy tile, rendered to a PNG at build time.

export const size = { width: 64, height: 64 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: MARK_COLORS.background,
          borderRadius: 14,
        }}
      >
        <svg width="64" height="64" viewBox="0 0 64 64">
          <path d={LETTER_A_PATH} fill={MARK_COLORS.letter} />
          <path d={DOT_PATH} fill={MARK_COLORS.dot} />
        </svg>
      </div>
    ),
    size
  )
}

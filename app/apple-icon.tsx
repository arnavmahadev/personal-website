import { ImageResponse } from 'next/og'
import { DOT_PATH, LETTER_A_PATH, MARK_COLORS } from '@/components/brandMark'

// The icon iPhones use when the site is saved to the home screen. iOS rounds the corners
// itself, so the tile is a full square, with a little more room around the mark.

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: MARK_COLORS.background }}>
        <svg width="180" height="180" viewBox="-6 -6 76 76">
          <path d={LETTER_A_PATH} fill={MARK_COLORS.letter} />
          <path d={DOT_PATH} fill={MARK_COLORS.dot} />
        </svg>
      </div>
    ),
    size
  )
}

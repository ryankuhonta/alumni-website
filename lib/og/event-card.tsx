import { ImageResponse } from 'next/og'

export const OG_SIZE = { width: 1200, height: 630 }

export interface EventCardData {
  title: string
  when: string
  where: string
}

/**
 * Converts an uploaded cover to a JPEG preview.
 *
 * Covers are stored as WebP, which Facebook, Viber and other link scrapers
 * reject, so every preview must be JPEG or PNG. The whole poster is kept
 * visible: it is fitted inside a 1200x630 canvas on top of a blurred, darkened
 * copy of itself, so portrait posters are not cropped.
 */
export async function renderPosterCard(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) return null

    const input = Buffer.from(await res.arrayBuffer())
    const { default: sharp } = await import('sharp')

    const background = await sharp(input)
      .resize(OG_SIZE.width, OG_SIZE.height, { fit: 'cover' })
      .blur(32)
      .modulate({ brightness: 0.45 })
      .toBuffer()

    const poster = await sharp(input)
      .resize({ height: OG_SIZE.height, fit: 'inside', withoutEnlargement: false })
      .toBuffer()

    const posterMeta = await sharp(poster).metadata()
    const left = Math.round((OG_SIZE.width - (posterMeta.width ?? 0)) / 2)
    const top = Math.round((OG_SIZE.height - (posterMeta.height ?? 0)) / 2)

    return await sharp(background)
      .composite([{ input: poster, left, top }])
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer()
  } catch (error) {
    console.error('Event poster card failed:', error)
    return null
  }
}

/**
 * Fallback card for events without a cover image: a branded 1200x630 PNG.
 */
export function renderEventCard({ title, when, where }: EventCardData) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #1e40af 0%, #1e3a8a 55%, #172554 100%)',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              backgroundColor: 'rgba(255,255,255,0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            LD
          </div>
          <div style={{ fontSize: 26, letterSpacing: 3, fontWeight: 600, opacity: 0.9 }}>
            LDSP ALUMNI ASSOCIATION
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: title.length > 60 ? 56 : 72, fontWeight: 700, lineHeight: 1.15 }}>
            {title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#bfdbfe' }}>{when}</div>
            {where && <div style={{ fontSize: 28, opacity: 0.85 }}>{where}</div>}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 24,
            opacity: 0.75,
          }}
        >
          <div>liceodesanpedroalumni.org</div>
          <div>Tap to view and RSVP</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      headers: {
        'content-type': 'image/png',
        'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      },
    }
  )
}

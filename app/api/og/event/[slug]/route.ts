import { createClient } from '@/lib/supabase/server'
import { renderEventCard, renderPosterCard } from '@/lib/og/event-card'
import { formatEventDate, formatEventTime } from '@/lib/event-format'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'

/**
 * GET /api/og/event/<uuid>.jpg
 *
 * The `.jpg` suffix matters: Viber and other scrapers only accept preview
 * images whose URL looks like an image file.
 *
 * A poster card is returned when the event has a cover image (the poster stays
 * fully visible on a blurred backdrop). Otherwise a branded PNG card is used.
 * Both are JPEG/PNG because scrapers reject the WebP covers themselves.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const id = slug.replace(/\.(?:jpe?g|png)$/i, '')

  let title = 'LDSP Alumni Event'
  let when = 'liceodesanpedroalumni.org'
  let where = ''
  let coverImage: string | null = null

  if (UUID.test(id)) {
    const supabase = await createClient()
    const { data: event } = await supabase
      .from('events')
      .select('title, event_date, event_time, venue, cover_image')
      .eq('id', id)
      .maybeSingle()

    if (event) {
      title = event.title
      when = `${formatEventDate(event.event_date)}${event.event_time ? ` at ${formatEventTime(event.event_time)}` : ''}`
      where = event.venue ?? ''
      coverImage = event.cover_image
    }
  }

  if (coverImage) {
    const jpeg = await renderPosterCard(coverImage)
    if (jpeg) {
      return new Response(new Uint8Array(jpeg), {
        headers: { 'content-type': 'image/jpeg', 'cache-control': CACHE },
      })
    }
  }

  return renderEventCard({ title, when, where })
}

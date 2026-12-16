import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import RSVPButton from '@/components/events/RSVPButton'
import ShareEventButton from '@/components/events/ShareEventButton'

const SITE_URL = 'https://www.liceodesanpedroalumni.org'
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Dates come from Postgres as `YYYY-MM-DD`. Parsing them as UTC and formatting
// in the server timezone can shift the day, so parse the parts directly.
function formatEventDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const weekday = DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${weekday}, ${MONTHS[month - 1]} ${day}, ${year}`
}

function formatEventTime(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hr = h % 12 || 12
  return `${hr}:${String(m).padStart(2, '0')} ${ampm}`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('title, description, event_date, event_time, venue, cover_image')
    .eq('id', id)
    .maybeSingle()

  if (!event) return { title: 'Event not found' }

  const { data: orgInfo } = await supabase
    .from('organization_info')
    .select('logo_url')
    .limit(1)
    .maybeSingle()

  const image = event.cover_image || orgInfo?.logo_url || undefined
  const when = `${formatEventDate(event.event_date)}${event.event_time ? ` at ${formatEventTime(event.event_time)}` : ''}`
  const where = event.venue ? ` · ${event.venue}` : ''
  const description = `${when}${where}. ${event.description}`.slice(0, 300)
  const url = `${SITE_URL}/events/${id}`

  return {
    title: event.title,
    description,
    openGraph: {
      type: 'article',
      url,
      title: event.title,
      description,
      images: image ? [{ url: image, alt: event.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description,
      images: image ? [image] : undefined,
    },
  }
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .single()

  if (!event) {
    notFound()
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let userRSVP = null
  if (user) {
    const { data } = await supabase
      .from('event_rsvps')
      .select('status')
      .eq('event_id', id)
      .eq('user_id', user.id)
      .single()
    userRSVP = data?.status || null
  }

  const { data: rsvpCounts } = await supabase
    .from('event_rsvps')
    .select('status')
    .eq('event_id', id)

  const goingCount = rsvpCounts?.filter((r) => r.status === 'going').length || 0
  const maybeCount = rsvpCounts?.filter((r) => r.status === 'maybe').length || 0

  const eventPath = `/events/${id}`
  const loginHref = `/login?next=${encodeURIComponent(eventPath)}`
  const registerHref = `/register?next=${encodeURIComponent(eventPath)}`

  return (
    <div className="py-12">
      <div className="max-w-4xl mx-auto px-4">
        {event.cover_image && (
          <img
            src={event.cover_image}
            alt={event.title}
            className="w-full h-auto max-h-[600px] object-contain rounded-lg mb-8 bg-gray-50"
          />
        )}

        <div className="flex items-start justify-between gap-4 mb-4">
          <h1 className="text-3xl font-bold">{event.title}</h1>
          <ShareEventButton title={event.title} />
        </div>

        <div className="font-semibold mb-4" style={{ color: 'var(--primary-color)' }}>
          {formatEventDate(event.event_date)}
          {event.event_time && ` at ${formatEventTime(event.event_time)}`}
        </div>

        {event.venue && (
          <p className="text-gray-600 mb-4">
            {event.venue}
            {event.map_url && (
              <a
                href={event.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline ml-2"
                style={{ color: 'var(--primary-color)' }}
              >
                (View Map)
              </a>
            )}
          </p>
        )}

        <div className="prose max-w-none mb-8">
          <p>{event.description}</p>
        </div>

        {/* RSVP Section */}
        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">RSVP</h2>

          {user ? (
            <RSVPButton
              eventId={id}
              currentRSVP={userRSVP}
              userId={user.id}
            />
          ) : (
            <div>
              <p className="text-sm text-gray-600 mb-3">
                Log in to RSVP so the organizers can plan ahead.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={loginHref}
                  className="px-4 py-2 rounded text-white font-semibold"
                  style={{ backgroundColor: 'var(--primary-color)' }}
                >
                  Log in
                </Link>
                <Link
                  href={registerHref}
                  className="px-4 py-2 rounded border font-semibold text-gray-700 hover:bg-white"
                >
                  Create an account
                </Link>
              </div>
            </div>
          )}

          <div className="mt-4 text-sm text-gray-600">
            <span className="font-semibold">{goingCount}</span> going
            <span className="mx-2">·</span>
            <span className="font-semibold">{maybeCount}</span> maybe
          </div>
        </div>
      </div>
    </div>
  )
}

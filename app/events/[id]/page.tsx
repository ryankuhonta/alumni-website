import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import RSVPButton from '@/components/events/RSVPButton'
import { formatEventDate, formatEventTime } from '@/lib/event-format'
import { isOfficer } from '@/lib/officers'

const SITE_URL = 'https://www.liceodesanpedroalumni.org'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('title, description, event_date, event_time, venue')
    .eq('id', id)
    .maybeSingle()

  if (!event) return { title: 'Event not found' }

  const when = `${formatEventDate(event.event_date)}${event.event_time ? ` at ${formatEventTime(event.event_time)}` : ''}`
  const where = event.venue ? ` · ${event.venue}` : ''
  const description = `${when}${where}. ${event.description}`.slice(0, 300)
  const url = `${SITE_URL}/events/${id}`
  // A `.png` path is required by Viber and other picky scrapers.
  const imageUrl = `${SITE_URL}/api/og/event/${id}.jpg`

  return {
    metadataBase: new URL(SITE_URL),
    title: event.title,
    description,
    openGraph: {
      type: 'article',
      url,
      title: event.title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: event.title, type: 'image/jpeg' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description,
      images: [imageUrl],
    },
    other: {
      'og:image:secure_url': imageUrl,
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

  const officersOnly = event.audience !== 'all'
  const viewerIsOfficer = officersOnly ? await isOfficer(supabase, user?.id) : false
  const canRsvp = !officersOnly || viewerIsOfficer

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

  const { data: rsvpCounts } = canRsvp
    ? await supabase.from('event_rsvps').select('status').eq('event_id', id)
    : { data: null }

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

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h1 className="text-3xl font-bold">{event.title}</h1>
          {officersOnly && (
            <span className="text-xs font-bold uppercase tracking-wide text-orange-800 bg-orange-100 rounded-full px-3 py-1">
              {event.audience === 'private' ? 'Private' : 'Officers only'}
            </span>
          )}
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

          {!canRsvp ? (
            <p className="text-sm text-gray-600">
              This event is for alumni officers. If you think you should be included,
              please contact an officer of the association.
            </p>
          ) : user ? (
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

          {canRsvp && (
            <div className="mt-4 text-sm text-gray-600">
              <span className="font-semibold">{goingCount}</span> going
              <span className="mx-2">·</span>
              <span className="font-semibold">{maybeCount}</span> maybe
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

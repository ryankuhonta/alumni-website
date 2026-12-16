'use client'

import { useState } from 'react'

interface ShareEventLinkProps {
  eventId: string
  title: string
}

/**
 * Admin-only "Share" action for an event.
 *
 * Always copies the public event URL: admins work on desktop, where the native
 * share sheet is clunky and the usual next step is pasting into Messenger.
 */
export default function ShareEventLink({ eventId, title }: ShareEventLinkProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    const url = `${window.location.origin}/events/${eventId}`

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt(`Copy the link for "${title}":`, url)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="text-blue-700 hover:underline"
      aria-label={`Copy the public link for ${title}`}
    >
      {copied ? 'Copied!' : 'Share'}
    </button>
  )
}

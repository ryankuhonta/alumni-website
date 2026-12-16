'use client'

import { useState } from 'react'

interface ShareEventLinkProps {
  eventId: string
  title: string
}

/**
 * Admin-only "Share" action for an event.
 *
 * Phones and tablets get the native share sheet (pick Messenger, Viber, ...);
 * desktop copies the link, because the Windows share sheet is clunky there and
 * the usual next step is pasting into a chat.
 */
export default function ShareEventLink({ eventId, title }: ShareEventLinkProps) {
  const [copied, setCopied] = useState(false)

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt(`Copy the link for "${title}":`, url)
    }
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/events/${eventId}`
    const isTouch = window.matchMedia('(pointer: coarse)').matches

    if (isTouch && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // Dismissing the share sheet is not a failure; anything else falls back.
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }

    await copyLink(url)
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

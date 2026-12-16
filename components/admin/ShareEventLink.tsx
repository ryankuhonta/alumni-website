'use client'

import { useState } from 'react'

interface ShareEventLinkProps {
  eventId: string
  title: string
}

/**
 * Admin-only "Share" action for an event: copies the public event URL (or opens
 * the native share sheet where one exists).
 */
export default function ShareEventLink({ eventId, title }: ShareEventLinkProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    const url = `${window.location.origin}/events/${eventId}`

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // The user dismissed the share sheet; don't fall back to copying.
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this link:', url)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="text-blue-700 hover:underline"
    >
      {copied ? 'Copied!' : 'Share'}
    </button>
  )
}

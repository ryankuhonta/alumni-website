'use client'

import { useState } from 'react'

interface ShareEventButtonProps {
  title: string
}

export default function ShareEventButton({ title }: ShareEventButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    const url = window.location.href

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
      className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold text-gray-700 hover:bg-gray-50 flex-shrink-0"
      aria-label="Share this event"
    >
      <span aria-hidden="true">📤</span>
      {copied ? 'Link copied!' : 'Share'}
    </button>
  )
}

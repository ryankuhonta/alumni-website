const FALLBACK = '/directory'

/**
 * Returns a path that is safe to redirect to after login/registration.
 *
 * Only local absolute paths are allowed: `//evil.com` and `https://evil.com`
 * are rejected so a shared link cannot turn `?next=` into an open redirect.
 */
export function getSafeNextPath(next: string | null | undefined, fallback: string = FALLBACK): string {
  if (!next) return fallback

  const value = next.trim()

  if (!value.startsWith('/')) return fallback
  if (value.startsWith('//')) return fallback
  if (value.startsWith('/\\')) return fallback

  const lower = value.toLowerCase()
  if (lower.startsWith('/http:') || lower.startsWith('/https:')) return fallback

  return value
}

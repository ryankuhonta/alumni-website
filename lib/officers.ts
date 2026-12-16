import { createClient } from '@/lib/supabase/server'

type ServerClient = Awaited<ReturnType<typeof createClient>>

/**
 * True when the user is an alumni officer: an admin/moderator, or someone with
 * a row in the `officers` table.
 *
 * Mirrors `alumni_v2.is_officer(uuid)`, which enforces the same rule in RLS.
 */
export async function isOfficer(
  supabase: ServerClient,
  userId: string | null | undefined
): Promise<boolean> {
  if (!userId) return false

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .single()

  if (profile?.role === 'admin' || profile?.role === 'moderator') return true

  const { data: officer } = await supabase
    .from('officers')
    .select('id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  return Boolean(officer)
}

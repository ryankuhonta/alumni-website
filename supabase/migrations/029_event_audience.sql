-- Migration 029: Event audience
--
-- Adds a per-event audience so officers-only events can exist next to
-- all-alumni events. Three values:
--
--   all       everyone sees it, everyone can RSVP      (existing default)
--   officers  everyone sees it, only officers can RSVP
--   private   only officers see it and can RSVP
--
-- Enforcement lives in RLS, so a shared direct link or a direct API call
-- cannot bypass it.

-- 1. Column -----------------------------------------------------------------

ALTER TABLE alumni_v2.events
  ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'all';

ALTER TABLE alumni_v2.events
  DROP CONSTRAINT IF EXISTS events_audience_check;
ALTER TABLE alumni_v2.events
  ADD CONSTRAINT events_audience_check
  CHECK (audience IN ('all', 'officers', 'private'));

-- 2. Officer helper ---------------------------------------------------------

CREATE OR REPLACE FUNCTION alumni_v2.is_officer(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = alumni_v2, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM alumni_v2.users u
    WHERE u.id = p_user_id
      AND u.role IN ('admin', 'moderator')
  )
  OR EXISTS (
    SELECT 1
    FROM alumni_v2.officers o
    WHERE o.user_id = p_user_id
  );
$$;

-- Policy expressions are evaluated with the caller's privileges, so anon needs
-- EXECUTE to evaluate the events policy below. The function only answers a
-- boolean for a UUID the caller already has.
REVOKE ALL ON FUNCTION alumni_v2.is_officer(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION alumni_v2.is_officer(uuid) TO anon, authenticated;

-- 3. Visibility -------------------------------------------------------------

DROP POLICY IF EXISTS "Anyone can view events" ON alumni_v2.events;

CREATE POLICY "Anyone can view events"
  ON alumni_v2.events FOR SELECT
  USING (
    audience <> 'private'
    OR alumni_v2.is_officer(auth.uid())
  );

-- 4. RSVP permission --------------------------------------------------------

DROP POLICY IF EXISTS "Users can manage own RSVPs" ON alumni_v2.event_rsvps;

CREATE POLICY "Users can manage own RSVPs"
  ON alumni_v2.event_rsvps FOR ALL
  TO authenticated
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM alumni_v2.events e
      WHERE e.id = event_rsvps.event_id
        AND (e.audience = 'all' OR alumni_v2.is_officer(auth.uid()))
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM alumni_v2.events e
      WHERE e.id = event_rsvps.event_id
        AND (e.audience = 'all' OR alumni_v2.is_officer(auth.uid()))
    )
  );

NOTIFY pgrst, 'reload schema';

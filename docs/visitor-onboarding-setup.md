# Public preview onboarding preparation

Status: migration and SQL verification completed by the owner. Real Supabase
registration, sessions, duplicate handling and rate-limit tests passed locally.
The owner reports scheduled cleanup job 1 is active; retention cleanup execution
has not been independently verified. Production runtime verification follows release.

## Required inputs

- Exact approved logo attachment or its local file path.
- Supabase project reference and permission to apply the migration.
- Deletion contact confirmed: harshvmishra123@gmail.com.
- Hosting region: Singapore. Proposed retention: 12 months. No automated visitor deletion.

Configure these environment variables through Vercel's existing project settings.
Never put secret values in chat, source files, browser-prefixed variables, or logs:

- SUPABASE_URL
- SUPABASE_SECRET_KEY
- PREVIEW_PRIVACY_CONTACT (optional override of the confirmed deletion contact)

## Intended implementation

Use same-origin Vercel Functions for registration and session verification. Validate
email and role server-side and normalize email using trim and lowercase. Upsert
on the normalized unique email, updating updated_at and consent_version without
returning visitor records or revealing whether an email already exists.

Registration must apply atomic, shared rate limiting and reject cross-origin
requests before privileged database access. Do not rely on per-process counters.
Do not log request bodies or raw email addresses.

After confirmed persistence, issue an unpredictable opaque session token in a
Secure, HttpOnly, SameSite=Lax cookie. Store only its SHA-256 hash in preview_sessions.
Verify the hash and expiry on the server on returning visits. Never treat a
localStorage flag as a verified session. This is participation onboarding, not
email ownership verification or a learning account.

The React route gate must preserve the requested internal URL and preserve the
existing Learn Coming Soon routing. A public privacy route is needed before form
submission. Do not include marketing consent or subscribe visitors to messages.
On database or session-service failure, show a useful retry state without claiming
success. Do not publish a mandatory gate until the actual backend passes tests.

Apply supabase/migrations/202611290001_preview_visitors.sql to the chosen project
only after authorization. Verify anonymous and authenticated roles cannot read or
write all three tables. Test uniqueness, role constraints, session expiry, rate
limits and failure recovery against the real project before deployment.

Deleting a visitor cascades to their sessions. Establish scheduled cleanup for
expired sessions and rate-limit buckets and document visitor-data retention.

## Fullscreen and logo

Keep fullscreen optional and capability-gated. The first-Home prompt follows
successful onboarding, with a non-sensitive dismissal marker only. Requests must
come directly from a click; errors need readable feedback. Preserve Esc exit and
fullscreenchange state updates. No orientation hacks or automatic fullscreen.

Use the supplied logo without redrawing. Navigation, favicon and touch assets
cannot be finalized until that source asset is available.

# Retention and maintenance proposal for approval

No SQL in this change has been executed. No scheduler has been enabled.

Registration no longer deletes unrelated expired records. An expired session is
still rejected by the API immediately; a rate-limit bucket resets on its next
attempt after expiry, independently of physical cleanup.

The schema migration creates an owner-only cleanup_preview_data() function.
Its advisory transaction lock prevents overlapping maintenance executions.
It deletes visitors whose original created_at is at least 12 calendar months old,
then expired sessions and rate-limit buckets. The existing cascade deletes all
sessions belonging to a deleted visitor. Updating or repeating a registration
does not restart the retention clock. A created_at index supports the retention scan.

The separate enable-preview-cleanup.sql file proposes an hourly Supabase Cron job.
It requires pg_cron to be enabled and separate approval before execution. Once
activated and observed working, normal deletion latency is up to one hour beyond
the 12-month threshold. Failed or paused jobs can exceed that window. Monitor
cron.job_run_details and investigate failures or a missing successful hourly run.
Use the Supabase dashboard's existing operational monitoring; no new service is required.

Do not describe visitor deletion as automatic until the job is enabled and a
successful execution and resulting cleanup have been verified. Until then the
current privacy wording must continue to say automated deletion is not implemented.
Any published retention promise must reflect the actual scheduling tolerance.
This process deletes live database records. Provider backups follow the provider's
separate backup lifecycle and are not immediately purged by this function.

Deletion requests to harshvmishra123@gmail.com remain a manual owner operation.
Deleting the matching visitor also revokes their sessions through the cascade.
This is distinct from routine scheduled retention.

Run order after approval: schema migration, verification SQL, then separately
enable Cron and its job. The verification transaction uses synthetic data and
rolls it back. It does not invoke global maintenance against existing visitors
and does not prove that the scheduler runs or that timed retention is operational.
Verify maintenance in an isolated test project with expired and retained fixtures
before activating it in the release project. Tables and RLS boundaries are unchanged.

-- SEPARATE APPROVAL REQUIRED. Do not run with the initial schema migration.
-- Enable Supabase Cron (pg_cron) in the dashboard first. Run as the database owner.
-- Hourly cleanup: deletion at 12 months plus up to one hour when the job is healthy.
-- Re-registration does not extend retention because created_at is unchanged.
-- Inspect cron.job_run_details for failures; scheduling alone is not proof it runs.
begin;
select cron.schedule(
  'simply-ai-preview-maintenance',
  '17 * * * *',
  'select public.cleanup_preview_data();'
);
commit;

-- Verification after activation (run separately):
-- select jobid, jobname, schedule, active from cron.job
-- where jobname = 'simply-ai-preview-maintenance';
-- select status, start_time, end_time, return_message from cron.job_run_details
-- where jobid in (select jobid from cron.job where jobname = 'simply-ai-preview-maintenance')
-- order by start_time desc limit 10;

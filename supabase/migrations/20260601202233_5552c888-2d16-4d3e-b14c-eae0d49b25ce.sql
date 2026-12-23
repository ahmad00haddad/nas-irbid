-- Disabled on 2026-12-23: this migration used to create a shared admin account
-- with a fixed password. It is now a no-op so a re-run cannot restore it.
-- Grant admin by adding a row to public.user_roles for a real user instead.
SELECT 1;

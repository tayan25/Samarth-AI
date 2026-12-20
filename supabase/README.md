# Profile access rollout

1. Run [audit.sql](audit.sql) as the project owner in staging. Review existing policies, role privileges, views, security definer routines and access to match_knowledge_documents. Column access flags indicate at least one accessible column, before row filtering.
2. Confirm profiles.id is a UUID matching the authenticated user ID. Compare the migration's column list to every client that uses profiles. Save existing grants and policies for rollback.
3. Apply [the profile migration](migrations/20261213000100_profile_access.sql) in staging. It replaces client grants, blocks anonymous access and limits signed-in users to reading, inserting and updating their own allowed profile fields. Existing restrictive policies may still narrow access.
4. Repeat the audit and test profile setup and updates with two separate accounts before production rollout. Review other tables and RPCs separately.

For a local regression test, run tests/fixture.sql, the migration and tests/profile_access.sql in order in an empty disposable PostgreSQL database. The fixture creates mock roles and authentication. Never run the fixture on Supabase.

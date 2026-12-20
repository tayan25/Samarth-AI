# Farmer community operations

Signed-in members can read every region. Region and language filters help discovery. Messages remain in the author's original language. Regular authors have stable aliases, so posts can be linked across threads. Deleting a thread removes its replies and associated reports.

## Reviewing reports

Assign a staff reviewer before opening participation. In the restricted Supabase Table Editor, review community_reports by reported_at and match post_id to community_posts.id. Keep reporter identities private. Reports do not automatically remove a message. Set hidden to true on the offending post or reply after review. Hiding a thread also hides its replies. Restore visibility by clearing the flag.

## Verifying experts

Confirm the member's identity, agricultural credentials and account ownership independently. Obtain permission to display their name and specialty on past and future contributions. In community_experts, enter the verified Auth user_id, display_name and specialty. Remove the entry to revoke the badge. Keep this workflow staff-only and never expose a service role key to browsers.

During the pilot, use two consenting accounts to test replies, reporting and removal with non-sensitive sample text. Check that guests cannot read discussions. Clean up the sample thread afterwards.

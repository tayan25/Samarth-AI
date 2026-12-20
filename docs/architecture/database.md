# Database access

The existing Supabase project remains the system of record. The frontend requests phone OTP and Google sign-in through Supabase Auth. After sign-in it checks the user ID in `profiles`. New users proceed to profile setup and returning users open the dashboard.

Profile setup upserts the authenticated ID, name, phone, email, village, district, state, occupation, business status, business type and update timestamp. Profile display reads by authenticated ID. Verify applicable row-level policies with separate test accounts before deployment.

The Python backend accesses knowledge documents, government schemes and related benefit, eligibility, document and source records. Its service key remains server-side. See [database workspace](../../supabase/README.md).

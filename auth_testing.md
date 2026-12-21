# Managed Clerk authentication testing

Read /app/memory/test_credentials.md before testing. No owner password/account was seeded. ADMIN_EMAIL is configured and the real owner must self-register with that verified email.

Use the auth skill references/clerk/testing.md as the test recipe. Bot protection blocks headless password sign-in and sign-up; this is expected. Do not circumvent bot protection or rewrite sign-in. Backend tests may create dev test users and session tokens via the documented Clerk Backend API; read CLERK_SECRET_KEY only inside the script, never print it. Always set a User-Agent for api.clerk.com. Use +clerk_test@example.com addresses (verification code 424242) for test accounts. POST /users, then POST /sessions, then POST /sessions/{id}/tokens with expires_in_seconds:600. Save test account email/password/user_id/role in /app/memory/test_credentials.md immediately after account creation. Keep test identities for regression.

For admin/member test identities, set role and env:'preview' in the Mongo users collection. Identity documents use user_id, email, name, role, env, BSON _id. API reads roles each request. Never use actual owner identity for test seeding.

Signed-in browser only using skill-supported short-lived sign-in tickets. POST /sign_in_tokens with user_id and expires_in_seconds:600, write ticket to a file without printing, read file inside browser session and remove after use. Wait for window.Clerk.loaded then signIn.create({strategy:'ticket',ticket}) followed by setActive({session:si.createdSessionId}). No token in URLs. If browser environment cannot share files, report authenticated UI limitation; don't fake a successful full login.

Verify unauthenticated GET /api/leads and /api/users and PATCH /api/leads/{id}: 401. Admin allowed; member 403. List/patch only admin, no private details from public POST. Client-injected role cannot grant admin. Demotion applies on next request. GET /api/me role unknown becomes member. Last admin cannot be demoted (409). Foreign env excluded from list, update404, does not count for last-admin guard. Use exact saved admin/member test users for follow-up tests.

UI: /admin redirects to /sign-in. Both email/password and Google visible. /sign-up uses Clerk SignUp. Dark theme login + user menu readable. Owner login fallback /admin. Signout / and signed-out again. Check mobile auth at375/450 and desktop.

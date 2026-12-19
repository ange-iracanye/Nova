# Nova V1 Production Security

## Implemented controls

- Passwords are stored with scrypt hashes; successful legacy-password logins are migrated to scrypt.
- Password comparisons use constant-time checks, and new passwords are validated against the registration policy.
- Registration enforces the minimum age of 16 on the server. Nova validates the date of birth but does not retain it.
- Production browser sessions use an HttpOnly, Secure cookie and server-side session storage.
- Production session storage requires `NOVA_DATABASE_URL` and an IPv4-reachable PostgreSQL host. It fails closed if the database is not configured or cannot be reached; it does not silently fall back to ephemeral SQLite.
- The Render deployment is intentionally single-instance while NovaCore still relies on process-level request serialization.
- Production CORS accepts explicitly configured HTTPS origins.
- Production routes require an authenticated Nova session except for the explicit public allowlist (registration, login, health/readiness and required auth flows).
- Public API documentation and the public demo are disabled in the V1 Render configuration with `NOVA_ENABLE_DOCS=false` and `NOVA_ENABLE_DEMO=false`.
- Request bodies and uploads have configured size limits. Login, registration, chat, account deletion and memory-clearing routes have configured rate limits.
- Responses include request IDs and production security headers, including CSP, HSTS, frame/content-type protections and a restrictive Permissions Policy.
- Per-user settings and long-term memory use user-scoped storage. Users can clear memory independently of deleting their account.
- Account deletion removes the user's database account, sessions, memory, settings, legacy local account copy and persisted conversations where those stores are configured.
- OpenRouter is the configured production AI provider. The V1 preflight requires a free primary model and free fallback; it rejects a paid model configuration.
- Production secrets (database URL, OpenRouter key and SMTP credentials) are configured through the hosting provider, not committed to Git.

## Readiness and operational boundaries

- `/health` confirms that the API process is responding.
- `/ready` checks required production configuration, PostgreSQL connectivity/authentication and the presence of the OpenRouter API key. It does not send a paid or billable model request.
- Run `python scripts/production_preflight.py` with the production environment variables before deployment.
- Keep the backend at one instance until request state is redesigned and tested for multi-instance operation.
- Source control cannot verify private Render secrets, the live Supabase/PostgreSQL credentials, real provider quotas, backups or deployed browser flows.

## Remaining hardening and launch checks

- Complete a CSRF review of every cookie-authenticated state-changing endpoint.
- Verify upload type validation, path traversal protections and resource limits with hostile inputs.
- Verify that secrets, passwords, session tokens and sensitive student content never appear in application or hosting logs.
- Test two-account isolation directly through the API, including conversations, settings, memory and learning data.
- Verify account deletion and memory clearing end-to-end on the deployed service.
- Verify database persistence after restart/redeploy and test backup restoration.
- Verify provider quota exhaustion and upstream errors fail safely without switching to paid inference.
- Review the Privacy Notice and Terms for the actual French/EU deployment before public registration.

## V1 release gate

Nova should not be described as publicly launched until:

1. Backend tests, frontend lint/build and security workflows pass on the exact release commit.
2. The production preflight passes with the intended secrets and free-model configuration.
3. Render deploys the exact verified commit, and `/health` and `/ready` return the expected results.
4. A real OpenRouter response succeeds and provider failures are handled safely.
5. Registration, login, chat, streaming, settings, conversations, memory and logout work in a clean browser profile.
6. Under-16 registration is rejected and two separate accounts cannot access each other's data.
7. Memory clearing and permanent account deletion work.
8. PostgreSQL-backed sessions and user data survive restart/redeploy.
9. Legal documents and rollback procedures have been reviewed.

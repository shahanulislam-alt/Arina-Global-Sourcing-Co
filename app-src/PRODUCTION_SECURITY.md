# Production security gate

The Cloudflare Worker requires a cryptographically verified Cloudflare Access application token for private APIs. Browser-local accounts are demo-only, and are no longer a production authorization mechanism. Configure Access **before merging or deploying** this branch; otherwise private APIs intentionally fail closed.

1. In Cloudflare Zero Trust, configure a self-hosted Access application for the administrator login URL (/api/auth/login) on the production hostname. Allow only approved administrator email addresses. Ensure its application cookie has root path scope and is sent to the private API paths, or configure an Access application covering the private API routes with the same application audience. Do not gate public catalogue GET or public inquiry POST. Verify cookie scope and redirects in staging, using an isolated KV namespace, before production.
2. Set Worker environment variables ACCESS_TEAM_DOMAIN (https://your-team.cloudflareaccess.com), ACCESS_AUD (the Access application audience tag), and ACCESS_ADMIN_EMAILS (comma-separated approved administrator emails). No passwords or tokens belong in Git.
3. Verify a logged-out visitor can browse the public site and submit inquiries, but receives 403 on private APIs. Verify signed-in admin can publish albums, sync the workspace and retrieve presentations. Verify expired, invalid, wrong-audience and unauthorized-email tokens fail.
4. Review existing KV records and access logs for possible prior unauthorized access. Back up existing records; do not reset production data. Avoid using the same KV namespace for previews.
5. The Express server is a local development server, not a hardened production deployment. Do not expose it publicly. AI generation routes in Express still need a separate authenticated Worker implementation or an authenticated backend migration. Existing browser demo passwords are reversibly encoded; do not reuse real passwords there.
6. KV read-modify-write is not transactional. Move shared orders/inquiries to transactional storage and large presentation files to object storage before multi-user commercial operation.

See https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ .

## Reconciliation
The Worker source was recovered from the live December 7 deployment source map and reconciled with the authorization gate, retaining its existing provider, presentation JSON and CAD API contracts. The Access application is configured for the two company domains. Actual provider calls and administrator OTP login require a live verification. Do not treat unverified desk hypotheses as sourced market research.

# Gmail send-only pilot setup

No Google passwords, refresh tokens or client secrets in GitHub. Gmail login must match the existing Cloudflare Access login identity for that mailbox. Only explicit clicks send messages. The sender is the authorized Gmail address, not the reserved company address. The pilot intentionally does not read Gmail inbox messages or move existing MX records. Use Gmail directly for its inbox. No permanent refresh tokens; reconnect after roughly an hour. Gmail API quotas and terms apply.

1. Create/select a Google Cloud project, enable Gmail API.
2. Google Auth Platform: Branding, Audience External (Testing), add each verified Gmail identity as a test user. Data Access: gmail.send plus openid/email. Configure Web application OAuth client with exact redirect URI https://mail.arinaglobalsourcing.com/oauth/google/callback.
3. In Cloudflare arina-business-mail Worker Settings, Variables and Secrets: set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET as secrets; set GMAIL_SESSION_KEY as a separate cryptographically random secret at least 32 characters (e.g. 32 random bytes hex-encoded). Never share them in chat, logs or source code.
4. Deploy both modules (worker.mjs and gmail.mjs) and apply migration-gmail.sql. Keep secrets on subsequent deployments.
5. Sign in, click Connect Gmail, select the same Gmail identity, approve permission, then compose a test message to an address you control and verify it in Gmail Sent and the recipient inbox. If the delivery status is uncertain, do not resend until checking Gmail Sent.
6. Incoming mail migration is a separate change requiring confirmed forwarding destinations for all four company mailboxes and verified backup/migration of existing mail. Do not replace root-domain MX records until approved and tested.

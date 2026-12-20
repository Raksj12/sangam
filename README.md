# Sangam — Indian-American Matchmaking

An installable Progressive Web App (PWA) for a US-focused matrimonial community. **Sangam is a working name only**; domain and trademark availability have not been checked.

## Run locally

```sh
npm install
npm run dev
```

`npm run dev` starts the React/Vite frontend and the Express API together. The frontend is at `http://localhost:5173`; Vite proxies `/api` requests to the API on `http://127.0.0.1:3001`.

### Test on a phone on the same Wi-Fi

Find this computer's IPv4 address with `ipconfig`, then start the app in PowerShell with that address as `APP_ORIGIN`:

```powershell
$env:APP_ORIGIN = "http://<computer-IPv4-address>:5173"
npm run dev
```

On the phone, open `http://<computer-IPv4-address>:5173`. Replace the placeholder with the computer's actual IPv4 address (for example, `192.168.4.27`). Keep both devices on the same trusted Wi-Fi network and use synthetic test accounts/data. If Windows Firewall prompts, allow access on private networks only.

## Deploy and install on iPhone

Render is the recommended hosting route for a free test deployment because one Node service can serve both the PWA and its API on the same HTTPS origin. The included `render.yaml` configures a free web service and sets `APP_ORIGIN` for the deployed URL so same-origin mutation checks work. If the Render URL changes, update `APP_ORIGIN` to match. Render free services sleep after 15 minutes without traffic, and their filesystem is ephemeral; local SQLite data can be lost when the service sleeps, restarts, or redeploys. Use only synthetic test accounts and data. See [Render's free-instance limits](https://render.com/docs/free) before deploying.

In Render, create a **Blueprint** from a GitHub repository containing this project, review the plan and environment variables, then deploy. Render will provide the public HTTPS URL. Do not upload real member data; this app is still a development foundation, not ready for public launch.

After deployment, open the Render URL in iPhone Safari, tap **Share**, then **Add to Home Screen**. The app opens standalone and caches the static app shell for offline startup; account and API functions require a network connection. API responses and member data are never cached by the service worker. This is an installable web app, not an App Store binary.

## Local development

The development server remains available with `npm run dev`. The production server can be started locally after a build with `npm run build` followed by `npm start`.

## Current scope

The site now has a responsive landing page, membership data from an Express API, local account registration/sign-in, private profile drafts and partner preferences, opt-in member discovery, block/unblock controls, member report intake, a moderator review queue, a restricted member directory with account activity, and local account deletion. API routes include `GET /api/health`, `GET /api/membership-plans`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `PUT /api/profile`, `GET /api/preferences`, `PUT /api/preferences`, `GET /api/discover`, `PUT /api/discoverability`, `GET /api/blocks`, `PUT /api/blocks/:memberId`, `DELETE /api/blocks/:memberId`, `POST /api/reports`, `GET /api/moderation/reports`, `GET /api/moderation/members`, `PATCH /api/moderation/reports/:reportId`, and `DELETE /api/account`.

The API stores local development data in SQLite outside the project folder by default (`%LOCALAPPDATA%\\Sangam\\sangam.sqlite` on Windows, or the XDG data directory on macOS/Linux); set `SANGAM_DATA_DIR` to override it. Keep this data out of OneDrive-synced folders. Passwords are stored as scrypt hashes; session tokens are random, held in `HttpOnly`/`SameSite=Lax` cookies, and stored hashed in SQLite. API responses use Helmet security headers, request-size limits, same-origin checks for browser mutations, and in-memory rate limits. Profiles are private by default. Members must explicitly opt in before a profile appears in discovery, which is restricted to signed-in members and does not expose email addresses or partner preferences. There is no public profile search or automated matching.

This is a development foundation, **not ready for real member data or public launch**. Reports can be reviewed and their workflow status audited in the local moderator queue. The restricted member directory at `/admin` shows member profile/account details and recorded account events to allowlisted moderators; it does not expose passwords, session tokens, or private prompt answers. Account events include registration, sign-in, profile updates, onboarding completion, and discovery changes. There are no moderator email/push alerts, staffed response process, or active monitoring; the dashboard must be checked manually, and reporting must not be relied on for urgent or real safety concerns. Configure moderator accounts with `SANGAM_MODERATOR_EMAILS` as a comma-separated allowlist before starting the API. In PowerShell, for example: `$env:SANGAM_MODERATOR_EMAILS = "moderator@example.com"; npm run dev`. Moderator accounts currently use the same local password authentication as members; production staff access requires verified identities, MFA, operational controls, and a documented response process. Email/phone verification, password reset, messaging, payments, backups, and production rate-limit storage are not implemented. Email verification is not configured, and the 18+ check is a self-attestation—not identity or age verification. Local accounts persist until deleted through the profile page or the configured local data directory is removed.

Run `npm test` for API endpoint tests, `npm run build` for a production frontend build and TypeScript checks, `npm run lint` for lint checks, and `npm run scenario` to execute 290 synthetic model-based API scenarios and generate `reports/scenario-test-report.md`.

## Product roadmap

1. **Done:** Private accounts and profiles, editable partner preferences, opt-in member discovery, block/unblock controls, report intake, an allowlisted moderation queue with an action audit trail, and a restricted member directory with account activity.
2. **Next:** Verified staff identities, MFA, moderator alerts, and a documented moderation response process.
3. **Planned:** Mutual-consent connection requests and a private requests inbox.
4. **Planned:** Messaging only after members mutually connect, with blocking/reporting protections.
5. **Planned:** Structured profile and preference filters before any automated matching is introduced.
6. **Planned:** Verified email, account recovery, and stronger adult-eligibility decisions.
7. **Planned:** Private photo storage, visibility controls, and moderation.
8. **Planned:** Subscription checkout and member plan management.
9. **Launch prerequisite:** Production hosting, shared rate limits, secure backups, monitoring, moderation operations, and legal/privacy review.

## Before handling member data

- Decide the launch audience, profile fields, visibility defaults, and family-assistance consent flow.
- Design adult-only registration, verified contact methods, secure authentication, profile controls, reporting, moderation, and account deletion. Treat age assurance as a privacy-sensitive decision; don't claim identity verification from an age entry alone.
- Choose production storage and deployment; protect database files and backups, add operational access controls, audit logging, and incident-response procedures.
- Replace the development-only in-memory rate limit with a shared store before running multiple API instances.
- Use a payment provider for checkout; clearly explain prices, renewals, receipts, and cancellation before accepting payment.
- Have qualified US counsel review privacy, consumer-protection, subscription, and state-specific requirements before launch.
- Do not describe a profile as verified or promise safety beyond checks the service actually performs.

Keep safety controls available to every member, including free members.

## Research references

- [FTC: Data Security](https://www.ftc.gov/business-guidance/privacy-security/data-security) — collect only what the service needs, protect retained information, and dispose of it securely.
- [FTC: What To Know About Romance Scams](https://consumer.ftc.gov/articles/what-know-about-romance-scams) — supports adding member education and easy reporting paths for suspicious profiles or requests for money.
- [FTC: COPPA FAQs](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) — review age-screening and child-privacy implications with counsel; this is not a substitute for an adult-eligibility design.

These are planning references, not a legal compliance determination. Recheck applicable federal and state requirements with counsel before launch.

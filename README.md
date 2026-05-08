# authflow-nextjs-starter

Next.js reference starter that demonstrates every public AuthFlow `/auth` endpoint for auth-user management, including session, password management, email verification, and full 2FA flows.

## 1. Create your owner organization

1. Sign up at https://www.authflow.net/sign-up.
2. Create your owner organization.
3. Copy your organization API key from the AuthFlow owner dashboard.

## 2. Configure environment

```bash
cp .env.example .env.local
```

Then update `.env.local`:

```bash
AUTHFLOW_BASE_URL=https://api.authflow.net
AUTHFLOW_API_KEY=af_your_owner_org_api_key
AUTHFLOW_DEFAULT_ROLE=user
```

## 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Route Coverage

This starter includes UI + proxy handlers for:

- Session
	- `GET /auth/fooBar`
	- `POST /auth/signUp`
	- `POST /auth/login`
	- `GET /auth/validate`
	- `GET /auth/me`
	- `GET /auth/logout`
- Password management
	- `POST /auth/forgot-password`
	- `POST /auth/reset-password`
	- `POST /auth/changePassword`
- Email verification
	- `GET /auth/verify-email`
	- `GET /auth/resend-verify-email`
- Two-factor
	- `POST /auth/2fa/enable`
	- `POST /auth/2fa/verify-setup`
	- `POST /auth/2fa/disable`
	- `POST /auth/2fa/verify-2fa`
	- `POST /auth/2fa/backup/email`
	- `POST /auth/2fa/verify-email-otp`
	- `POST /auth/2fa/recovery-codes`
	- `POST /auth/2fa/verify-recovery`

## Architecture

- Client UI: `app/page.tsx`
- Server proxy: `app/api/authflow/[...path]/route.ts`

The proxy keeps your owner API key server-side and forwards requests to AuthFlow.


'use client'

import { FormEvent, useMemo, useState } from 'react'

type HttpMethod = 'GET' | 'POST'

type FieldSpec = {
  name: string
  required: boolean
  placeholder?: string
  defaultValue?: string
}

type EndpointSpec = {
  id: string
  group: 'session' | 'passwordManagement' | 'emailVerification' | 'twoFactor'
  title: string
  method: HttpMethod
  path: string
  description: string
  fields: FieldSpec[]
}

type SharedState = {
  foobar: string
  tempToken: string
  sessionToken: string
  email: string
  role: string
  org_id: string
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: 'foobar',
    group: 'session',
    title: 'Pre-auth token',
    method: 'GET',
    path: '/auth/fooBar',
    description: 'Create a short-lived anti-abuse token before sign-up or login.',
    fields: [
      { name: 'identity', required: true, placeholder: 'user@example.com' },
      { name: 'api_key', required: false, placeholder: 'Optional if AUTHFLOW_API_KEY is set server-side' },
      { name: 'role', required: false, defaultValue: 'user' },
    ],
  },
  {
    id: 'signup',
    group: 'session',
    title: 'Sign up auth user',
    method: 'POST',
    path: '/auth/signUp',
    description: 'Create an auth user inside your owner organization.',
    fields: [
      { name: 'foobar', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'password', required: true, placeholder: 'TestPass123!' },
      { name: 'fullname', required: true, placeholder: 'Jane Doe' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'api_key', required: false, placeholder: 'Optional if AUTHFLOW_API_KEY is set server-side' },
      { name: 'disclaimed', required: true, defaultValue: 'true' },
    ],
  },
  {
    id: 'login',
    group: 'session',
    title: 'Login auth user',
    method: 'POST',
    path: '/auth/login',
    description: 'Authenticate and return session token or 2FA challenge.',
    fields: [
      { name: 'foobar', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'password', required: true, placeholder: 'TestPass123!' },
      { name: 'api_key', required: false, placeholder: 'Optional if AUTHFLOW_API_KEY is set server-side' },
      { name: 'role', required: true, defaultValue: 'user' },
    ],
  },
  {
    id: 'validate',
    group: 'session',
    title: 'Validate session',
    method: 'GET',
    path: '/auth/validate',
    description: 'Validate current session token.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
    ],
  },
  {
    id: 'me',
    group: 'session',
    title: 'Current user profile',
    method: 'GET',
    path: '/auth/me',
    description: 'Return current auth user profile from session token.',
    fields: [{ name: 'sessionToken', required: true }],
  },
  {
    id: 'logout',
    group: 'session',
    title: 'Logout auth user',
    method: 'GET',
    path: '/auth/logout',
    description: 'Invalidate current user session.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
    ],
  },
  {
    id: 'forgot-password',
    group: 'passwordManagement',
    title: 'Forgot password',
    method: 'POST',
    path: '/auth/forgot-password',
    description: 'Request password reset email.',
    fields: [
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'api_key', required: false, placeholder: 'Optional if AUTHFLOW_API_KEY is set server-side' },
      { name: 'role', required: false, defaultValue: 'user' },
    ],
  },
  {
    id: 'reset-password',
    group: 'passwordManagement',
    title: 'Reset password',
    method: 'POST',
    path: '/auth/reset-password',
    description: 'Complete password reset with token from reset email.',
    fields: [
      { name: 'token', required: true, placeholder: 'Token from email link' },
      { name: 'newPassword', required: true, placeholder: 'NewPass123!' },
    ],
  },
  {
    id: 'change-password',
    group: 'passwordManagement',
    title: 'Change password',
    method: 'POST',
    path: '/auth/changePassword',
    description: 'Change password using active session token.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'oldPassword', required: true, placeholder: 'OldPass123!' },
      { name: 'newPassword', required: true, placeholder: 'NewPass123!' },
    ],
  },
  {
    id: 'verify-email',
    group: 'emailVerification',
    title: 'Verify email',
    method: 'GET',
    path: '/auth/verify-email',
    description: 'Verify user email using token from verification email.',
    fields: [{ name: 'token', required: true, placeholder: 'Verification token from email link' }],
  },
  {
    id: 'resend-verify-email',
    group: 'emailVerification',
    title: 'Resend verification email',
    method: 'GET',
    path: '/auth/resend-verify-email',
    description: 'Resend email verification for an auth user.',
    fields: [
      { name: 'foobar', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'api_key', required: false, placeholder: 'Optional if AUTHFLOW_API_KEY is set server-side' },
      { name: 'role', required: false, defaultValue: 'user' },
    ],
  },
  {
    id: '2fa-enable',
    group: 'twoFactor',
    title: '2FA: Enable',
    method: 'POST',
    path: '/auth/2fa/enable',
    description: 'Generate TOTP secret and QR code.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
    ],
  },
  {
    id: '2fa-verify-setup',
    group: 'twoFactor',
    title: '2FA: Verify setup',
    method: 'POST',
    path: '/auth/2fa/verify-setup',
    description: 'Confirm setup code and enable 2FA for user.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'totpCode', required: true, placeholder: '123456' },
      { name: 'secret', required: true, placeholder: 'Secret returned by /auth/2fa/enable' },
    ],
  },
  {
    id: '2fa-disable',
    group: 'twoFactor',
    title: '2FA: Disable',
    method: 'POST',
    path: '/auth/2fa/disable',
    description: 'Disable 2FA using current password.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'password', required: true, placeholder: 'Current password' },
    ],
  },
  {
    id: '2fa-verify-2fa',
    group: 'twoFactor',
    title: '2FA: Verify login challenge',
    method: 'POST',
    path: '/auth/2fa/verify-2fa',
    description: 'Exchange tempToken + TOTP for session token.',
    fields: [
      { name: 'tempToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'totpCode', required: true, placeholder: '123456' },
    ],
  },
  {
    id: '2fa-backup-email',
    group: 'twoFactor',
    title: '2FA: Send backup email OTP',
    method: 'POST',
    path: '/auth/2fa/backup/email',
    description: 'Send fallback email OTP from tempToken challenge.',
    fields: [
      { name: 'tempToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
    ],
  },
  {
    id: '2fa-verify-email-otp',
    group: 'twoFactor',
    title: '2FA: Verify email OTP',
    method: 'POST',
    path: '/auth/2fa/verify-email-otp',
    description: 'Exchange email OTP challenge for session token.',
    fields: [
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'emailOTP', required: true, placeholder: '123456' },
    ],
  },
  {
    id: '2fa-recovery-codes',
    group: 'twoFactor',
    title: '2FA: Regenerate recovery codes',
    method: 'POST',
    path: '/auth/2fa/recovery-codes',
    description: 'Generate a fresh recovery code list.',
    fields: [
      { name: 'sessionToken', required: true },
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'password', required: true, placeholder: 'Current password' },
    ],
  },
  {
    id: '2fa-verify-recovery',
    group: 'twoFactor',
    title: '2FA: Verify recovery code',
    method: 'POST',
    path: '/auth/2fa/verify-recovery',
    description: 'Exchange recovery code for a session token.',
    fields: [
      { name: 'email', required: true, placeholder: 'user@example.com' },
      { name: 'org_id', required: true, placeholder: 'Organization UUID' },
      { name: 'role', required: true, defaultValue: 'user' },
      { name: 'recoveryCode', required: true, placeholder: 'AB12CD34' },
    ],
  },
]

const SHARED_KEYS: Record<string, keyof SharedState> = {
  foobar: 'foobar',
  tempToken: 'tempToken',
  sessionToken: 'sessionToken',
  email: 'email',
  role: 'role',
  org_id: 'org_id',
}

const GROUP_ORDER: EndpointSpec['group'][] = ['session', 'passwordManagement', 'emailVerification', 'twoFactor']

const GROUP_LABELS: Record<EndpointSpec['group'], string> = {
  session: 'Session Routes',
  passwordManagement: 'Password Management Routes',
  emailVerification: 'Email Verification Routes',
  twoFactor: 'Two-Factor Routes',
}

function routePathToProxy(path: string): string {
  return `/api/authflow${path}`
}

function renderPrettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}

export default function Home() {
  const [forms, setForms] = useState<Record<string, Record<string, string>>>(() => {
    const initialState: Record<string, Record<string, string>> = {}
    for (const endpoint of ENDPOINTS) {
      const entry: Record<string, string> = {}
      endpoint.fields.forEach((field) => {
        entry[field.name] = field.defaultValue || ''
      })
      initialState[endpoint.id] = entry
    }
    return initialState
  })

  const [shared, setShared] = useState<SharedState>({
    foobar: '',
    tempToken: '',
    sessionToken: '',
    email: '',
    role: 'user',
    org_id: '',
  })

  const [responses, setResponses] = useState<Record<string, { status: number; data: unknown }>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({})

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      label: GROUP_LABELS[group],
      endpoints: ENDPOINTS.filter((endpoint) => endpoint.group === group),
    }))
  }, [])

  const setFieldValue = (endpointId: string, fieldName: string, value: string): void => {
    setForms((prev) => ({
      ...prev,
      [endpointId]: {
        ...prev[endpointId],
        [fieldName]: value,
      },
    }))
  }

  const inferValue = (fieldName: string, value: string): string => {
    if (value) return value
    const sharedKey = SHARED_KEYS[fieldName]
    if (sharedKey) {
      return shared[sharedKey] || ''
    }
    return ''
  }

  const updateSharedFromRequest = (values: Record<string, string>): void => {
    setShared((prev) => {
      const next = { ...prev }
      Object.entries(SHARED_KEYS).forEach(([requestKey, sharedKey]) => {
        if (values[requestKey]) {
          next[sharedKey] = values[requestKey]
        }
      })
      return next
    })
  }

  const updateSharedFromResponse = (data: unknown): void => {
    if (!data || typeof data !== 'object') return
    const payload = data as Record<string, unknown>
    setShared((prev) => ({
      ...prev,
      foobar: typeof payload.foobar === 'string' ? payload.foobar : prev.foobar,
      tempToken: typeof payload.tempToken === 'string' ? payload.tempToken : prev.tempToken,
      sessionToken: typeof payload.token === 'string' ? payload.token : prev.sessionToken,
      email: typeof payload.email === 'string' ? payload.email : prev.email,
      role: typeof payload.role === 'string' ? payload.role : prev.role,
      org_id: typeof payload.org_id === 'string' ? payload.org_id : prev.org_id,
    }))
  }

  const callEndpoint = async (endpoint: EndpointSpec, event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setSubmitting((prev) => ({ ...prev, [endpoint.id]: true }))
    setErrors((prev) => ({ ...prev, [endpoint.id]: '' }))

    const rawValues = forms[endpoint.id] || {}
    const mergedValues: Record<string, string> = {}
    endpoint.fields.forEach((field) => {
      mergedValues[field.name] = inferValue(field.name, rawValues[field.name] || '')
    })

    const missingRequired = endpoint.fields
      .filter((field) => field.required)
      .filter((field) => !mergedValues[field.name])

    if (missingRequired.length > 0) {
      setErrors((prev) => ({
        ...prev,
        [endpoint.id]: `Missing required fields: ${missingRequired.map((field) => field.name).join(', ')}`,
      }))
      setSubmitting((prev) => ({ ...prev, [endpoint.id]: false }))
      return
    }

    updateSharedFromRequest(mergedValues)

    try {
      const filteredValues: Record<string, string> = {}
      Object.entries(mergedValues).forEach(([key, value]) => {
        if (value !== '') {
          filteredValues[key] = value
        }
      })

      let response: Response
      const target = routePathToProxy(endpoint.path)

      if (endpoint.method === 'GET') {
        const query = new URLSearchParams(filteredValues).toString()
        response = await fetch(`${target}${query ? `?${query}` : ''}`, {
          method: 'GET',
        })
      } else {
        response = await fetch(target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(filteredValues),
        })
      }

      const contentType = response.headers.get('content-type') || ''
      let parsedData: unknown
      if (contentType.includes('application/json')) {
        parsedData = await response.json()
      } else {
        parsedData = await response.text()
      }

      setResponses((prev) => ({
        ...prev,
        [endpoint.id]: {
          status: response.status,
          data: parsedData,
        },
      }))

      updateSharedFromResponse(parsedData)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setErrors((prev) => ({ ...prev, [endpoint.id]: message }))
    } finally {
      setSubmitting((prev) => ({ ...prev, [endpoint.id]: false }))
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 rounded-xl border border-emerald-600/40 bg-zinc-900/80 p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-emerald-400">AuthFlow Next.js Starter</p>
          <h1 className="mt-2 text-3xl font-bold">Full /auth route demo for Owner Organizations</h1>
          <p className="mt-3 text-sm text-zinc-300">
            This starter calls every public AuthFlow <code>/auth</code> endpoint through server-side Next.js route handlers.
            Create an owner org first at{' '}
            <a className="text-emerald-300 underline" href="https://www.authflow.net/sign-up" target="_blank" rel="noreferrer">
              authflow.net/sign-up
            </a>
            , then set env vars and start testing.
          </p>
          <div className="mt-4 grid gap-2 text-xs text-zinc-300 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared foobar:</span> {shared.foobar || 'not set'}
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared sessionToken:</span> {shared.sessionToken || 'not set'}
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared tempToken:</span> {shared.tempToken || 'not set'}
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared email:</span> {shared.email || 'not set'}
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared role:</span> {shared.role || 'not set'}
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <span className="font-semibold text-zinc-100">Shared org_id:</span> {shared.org_id || 'not set'}
            </div>
          </div>
        </header>

        {grouped.map((group) => (
          <section key={group.group} className="mb-10">
            <h2 className="mb-4 text-xl font-semibold text-emerald-300">{group.label}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {group.endpoints.map((endpoint) => {
                const endpointResponse = responses[endpoint.id]
                return (
                  <article key={endpoint.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="text-lg font-semibold">{endpoint.title}</h3>
                      <span className={`rounded px-2 py-1 text-xs font-semibold ${endpoint.method === 'GET' ? 'bg-blue-500/20 text-blue-300' : 'bg-violet-500/20 text-violet-300'}`}>
                        {endpoint.method}
                      </span>
                    </div>

                    <p className="mb-1 text-sm text-zinc-300">{endpoint.description}</p>
                    <p className="mb-3 font-mono text-xs text-zinc-400">{endpoint.path}</p>

                    <form className="space-y-3" onSubmit={(event) => callEndpoint(endpoint, event)}>
                      {endpoint.fields.map((field) => (
                        <label key={`${endpoint.id}-${field.name}`} className="block">
                          <span className="mb-1 block text-xs font-medium text-zinc-300">
                            {field.name}
                            {field.required ? <span className="ml-1 text-red-300">*</span> : null}
                          </span>
                          <input
                            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
                            value={forms[endpoint.id]?.[field.name] || ''}
                            placeholder={field.placeholder || ''}
                            onChange={(event) => setFieldValue(endpoint.id, field.name, event.target.value)}
                          />
                        </label>
                      ))}

                      <button
                        className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                        type="submit"
                        disabled={Boolean(submitting[endpoint.id])}
                      >
                        {submitting[endpoint.id] ? 'Sending request...' : `Call ${endpoint.method} ${endpoint.path}`}
                      </button>
                    </form>

                    {errors[endpoint.id] ? (
                      <p className="mt-3 rounded-md border border-red-700/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">{errors[endpoint.id]}</p>
                    ) : null}

                    {endpointResponse ? (
                      <div className="mt-3">
                        <p className="mb-2 text-xs text-zinc-300">
                          Status:{' '}
                          <span className={`font-semibold ${endpointResponse.status >= 200 && endpointResponse.status < 300 ? 'text-emerald-300' : 'text-amber-300'}`}>
                            {endpointResponse.status}
                          </span>
                        </p>
                        <pre className="max-h-72 overflow-auto rounded-md border border-zinc-700 bg-zinc-950 p-3 text-xs text-zinc-200">
                          {typeof endpointResponse.data === 'string' ? endpointResponse.data : renderPrettyJson(endpointResponse.data)}
                        </pre>
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}

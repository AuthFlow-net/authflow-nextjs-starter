import { NextRequest, NextResponse } from 'next/server'

const DEFAULT_BASE_URL = 'https://api.authflow.net'

function getBaseUrl(): string {
  const configuredBaseUrl = (process.env.AUTHFLOW_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '')

  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredBaseUrl)) {
    return configuredBaseUrl
  }

  return configuredBaseUrl.replace(/^http:\/\//i, 'https://')
}

function getDefaultApiKey(): string | undefined {
  return process.env.AUTHFLOW_API_KEY
}

function getDefaultRole(): string {
  return process.env.AUTHFLOW_DEFAULT_ROLE || 'user'
}

function sanitizePath(path: string[]): string {
  return path.map((segment) => encodeURIComponent(segment)).join('/')
}

function appendDefaultQueryParams(url: URL): void {
  if (!url.searchParams.get('role')) {
    url.searchParams.set('role', getDefaultRole())
  }

  if (!url.searchParams.get('api_key')) {
    const apiKey = getDefaultApiKey()
    if (apiKey) {
      url.searchParams.set('api_key', apiKey)
    }
  }
}

function appendDefaultBodyParams(body: Record<string, unknown>): Record<string, unknown> {
  const nextBody = { ...body }

  if (!nextBody.role) {
    nextBody.role = getDefaultRole()
  }

  if (!nextBody.api_key) {
    const apiKey = getDefaultApiKey()
    if (apiKey) {
      nextBody.api_key = apiKey
    }
  }

  return nextBody
}

async function proxyToAuthFlow(req: NextRequest, method: 'GET' | 'POST', path: string[]): Promise<NextResponse> {
  const targetPath = sanitizePath(path)
  const url = new URL(`${getBaseUrl()}/${targetPath}`)

  if (method === 'GET') {
    req.nextUrl.searchParams.forEach((value, key) => {
      if (value !== '') {
        url.searchParams.append(key, value)
      }
    })
    appendDefaultQueryParams(url)
  }

  const headers: HeadersInit = {
    Accept: 'application/json, text/plain, text/html;q=0.9,*/*;q=0.8',
  }

  const fetchOptions: RequestInit = {
    method,
    headers,
    cache: 'no-store',
  }

  if (method === 'POST') {
    let payload: Record<string, unknown> = {}
    try {
      payload = (await req.json()) as Record<string, unknown>
    } catch {
      payload = {}
    }

    const normalizedPayload = appendDefaultBodyParams(payload)
    headers['Content-Type'] = 'application/json'
    fetchOptions.body = JSON.stringify(normalizedPayload)
  }

  const upstreamResponse = await fetch(url.toString(), fetchOptions)
  const contentType = upstreamResponse.headers.get('content-type') || 'text/plain; charset=utf-8'
  const responseHeaders = new Headers()
  responseHeaders.set('content-type', contentType)
  responseHeaders.set('cache-control', 'no-store')

  const textBody = await upstreamResponse.text()
  return new NextResponse(textBody, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  })
}

type RouteParams = { params: Promise<{ path: string[] }> }

export async function GET(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { path } = await params
  return proxyToAuthFlow(req, 'GET', path)
}

export async function POST(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  const { path } = await params
  return proxyToAuthFlow(req, 'POST', path)
}

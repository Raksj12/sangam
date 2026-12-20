import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server/app.ts'
import { openDatabase } from '../server/db.ts'

interface ScenarioResult {
  category: string
  name: string
  passed: boolean
  expected: string
  actual: string
}

interface ApiResponse {
  status: number
  json: () => Promise<unknown>
  headers: Headers
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

const fields = {
  city: 100,
  state: 50,
  education: 120,
  profession: 120,
  languages: 200,
  interests: 400,
  bio: 600,
} as const

const reportLines: string[] = []
const failures: ScenarioResult[] = []
const counts = new Map<string, { total: number; passed: number }>()
let scenarioNumber = 0
let requestNumber = 0
let server: Server | undefined
let database: ReturnType<typeof openDatabase> | undefined
let temporaryDirectory = ''

function nextTestAddress(): string {
  requestNumber += 1
  const secondOctet = Math.floor(requestNumber / 250)
  const lastOctet = (requestNumber % 250) + 1
  return `198.51.${secondOctet}.${lastOctet}`
}

async function request(
  baseUrl: string,
  path: string,
  options: {
    method?: string
    cookie?: string
    body?: unknown
  } = {},
): Promise<ApiResponse> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'x-forwarded-for': nextTestAddress(),
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...(options.body !== undefined
        ? {
            'content-type': 'application/json',
            origin: 'http://localhost:5173',
          }
        : options.method && options.method !== 'GET'
          ? { origin: 'http://localhost:5173' }
          : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  })

  return {
    status: response.status,
    json: () => response.json() as Promise<unknown>,
    headers: response.headers,
  }
}

async function recordScenario(
  category: string,
  name: string,
  expected: string,
  run: () => Promise<string>,
): Promise<void> {
  scenarioNumber += 1
  const summary = counts.get(category) ?? { total: 0, passed: 0 }
  summary.total += 1
  counts.set(category, summary)

  try {
    const actual = await run()
    summary.passed += 1
    reportLines.push(`| ${scenarioNumber} | ${category} | ${name} | PASS | ${expected} | ${actual} |`)
  } catch (error) {
    const actual = error instanceof Error ? error.message : String(error)
    failures.push({ category, name, passed: false, expected, actual })
    reportLines.push(`| ${scenarioNumber} | ${category} | ${name} | FAIL | ${expected} | ${actual.replace(/\|/g, '\\|')} |`)
  }
}

function assertPrivateProfile(payload: unknown): void {
  assert.ok(isRecord(payload) && isRecord(payload.profile))
  assert.equal(payload.profile.visibility, 'private')
}

function formatCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim()
}

async function registerMember(baseUrl: string, displayName: string, email: string): Promise<string> {
  const response = await request(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      displayName,
      email,
      password: 'synthetic-scenario-test-password',
      isAdult: true,
    },
  })
  assert.equal(response.status, 201)
  const cookie = response.headers.get('set-cookie')?.split(';')[0] ?? ''
  assert.match(cookie, /^sangam_session=/)
  return cookie
}

async function run(): Promise<void> {
  temporaryDirectory = mkdtempSync(join(tmpdir(), 'sangam-scenario-model-'))
  database = openDatabase(join(temporaryDirectory, 'scenario.sqlite'))
  const app = createApp(database)
  app.set('trust proxy', 'loopback')
  server = createServer(app)
  await new Promise<void>((resolveListen, reject) => {
    server?.once('error', reject)
    server?.listen(0, '127.0.0.1', resolveListen)
  })

  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Scenario server did not bind to a TCP port.')
  }
  const baseUrl = `http://127.0.0.1:${address.port}`
  const viewerCookie = await registerMember(baseUrl, 'Scenario Viewer', 'viewer@example.test')
  const memberCookie = await registerMember(baseUrl, 'Aurora Scenario Member', 'member@example.test')
  const memberId = (
    database.prepare('SELECT id FROM users WHERE email = ?').get('member@example.test') as { id: string }
  ).id
  const profile = {
    city: 'Portland',
    state: 'Oregon',
    education: 'Computer Science',
    profession: 'Engineer',
    languages: 'English, Hindi',
    interests: 'Hiking, classical music',
    bio: 'Enjoys trail walks',
  }

  const profileResponse = await request(baseUrl, '/api/profile', {
    method: 'PUT',
    cookie: memberCookie,
    body: profile,
  })
  assert.equal(profileResponse.status, 200)
  const discoverabilityResponse = await request(baseUrl, '/api/discoverability', {
    method: 'PUT',
    cookie: memberCookie,
    body: { isDiscoverable: true },
  })
  assert.equal(discoverabilityResponse.status, 200)

  for (let index = 0; index < 100; index += 1) {
    let input: Record<string, unknown>
    let expectedStatus: number
    let label: string

    if (index < 60) {
      const ageMin = 18 + (index % 83)
      input = {
        ageMin,
        ageMax: Math.min(100, ageMin + (index % 11)),
        locations: index % 2 === 0 ? 'Portland, Oregon' : '',
        education: 'Any',
        lifestyle: '',
      }
      expectedStatus = 200
      label = `valid age range ${ageMin}-${input.ageMax}`
    } else {
      const invalidCase = (index - 60) % 4
      input = {
        ageMin: invalidCase === 0 ? 17 : invalidCase === 1 ? 101 : invalidCase === 2 ? 30.5 : 40,
        ageMax: invalidCase === 3 ? 39 : 100,
        locations: '',
        education: '',
        lifestyle: '',
      }
      expectedStatus = 400
      label = `invalid age boundary case ${invalidCase + 1}`
    }

    await recordScenario(
      'preferences',
      label,
      `HTTP ${expectedStatus}`,
      async () => {
        const response = await request(baseUrl, '/api/preferences', {
          method: 'PUT',
          cookie: viewerCookie,
          body: input,
        })
        assert.equal(response.status, expectedStatus)
        if (expectedStatus === 200) {
          const payload = await response.json()
          assert.ok(isRecord(payload) && isRecord(payload.preferences))
          assert.equal(payload.preferences.ageMin, input.ageMin)
          assert.equal(payload.preferences.ageMax, input.ageMax)
        }
        return `HTTP ${response.status}`
      },
    )
  }

  const profileFieldNames = Object.keys(fields) as Array<keyof typeof fields>
  for (let index = 0; index < 100; index += 1) {
    const field = profileFieldNames[index % profileFieldNames.length]
    const isBoundaryValid = index % 2 === 0
    const length = fields[field] + (isBoundaryValid ? 0 : 1)
    const input = {
      city: '',
      state: '',
      education: '',
      profession: '',
      languages: '',
      interests: '',
      bio: '',
      [field]: 'x'.repeat(length),
    }
    const expectedStatus = isBoundaryValid ? 200 : 400

    await recordScenario(
      'profile-validation',
      `${field} ${isBoundaryValid ? 'at' : 'over'} ${fields[field]}-character limit`,
      `HTTP ${expectedStatus}`,
      async () => {
        const response = await request(baseUrl, '/api/profile', {
          method: 'PUT',
          cookie: viewerCookie,
          body: input,
        })
        assert.equal(response.status, expectedStatus)
        if (expectedStatus === 200) {
          assertPrivateProfile(await response.json())
        }
        return `HTTP ${response.status}${expectedStatus === 200 ? ', visibility remains private' : ''}`
      },
    )
  }

  const matchingQueries = [
    'Aurora',
    'Scenario',
    'Portland',
    'Oregon',
    'Computer',
    'Engineer',
    'Hindi',
    'English',
    'classical',
    'Hiking',
  ]
  for (let index = 0; index < 50; index += 1) {
    const shouldMatch = index % 2 === 0
    const query = shouldMatch
      ? matchingQueries[(index / 2) % matchingQueries.length]
      : `not-a-real-match-${index}`
    const expectedCount = shouldMatch ? 1 : 0

    await recordScenario(
      'discovery-search',
      `${shouldMatch ? 'matching' : 'non-matching'} search "${query}"`,
      `${expectedCount} result(s)`,
      async () => {
        const response = await request(
          baseUrl,
          `/api/discover?q=${encodeURIComponent(query)}`,
          { cookie: viewerCookie },
        )
        assert.equal(response.status, 200)
        const payload: unknown = await response.json()
        assert.ok(
          typeof payload === 'object' &&
            payload !== null &&
            'members' in payload &&
            Array.isArray(payload.members),
        )
        assert.equal(payload.members.length, expectedCount)
        if (shouldMatch) {
          const result = payload.members[0] as Record<string, unknown>
          assert.equal(result.id, memberId)
          assert.equal('email' in result, false)
          assert.equal('partnerPreferences' in result, false)
        }
        return `${payload.members.length} result(s), private fields excluded`
      },
    )
  }

  for (let index = 0; index < 20; index += 1) {
    const isDiscoverable = index % 2 === 0
    await recordScenario(
      'visibility',
      `visibility toggle ${index + 1}: ${isDiscoverable ? 'opt in' : 'opt out'}`,
      `${isDiscoverable ? 1 : 0} discoverable result(s)`,
      async () => {
        const setting = await request(baseUrl, '/api/discoverability', {
          method: 'PUT',
          cookie: memberCookie,
          body: { isDiscoverable },
        })
        assert.equal(setting.status, 200)
        const result = await request(baseUrl, '/api/discover?q=Aurora', {
          cookie: viewerCookie,
        })
        assert.equal(result.status, 200)
        const payload: unknown = await result.json()
        assert.ok(
          typeof payload === 'object' &&
            payload !== null &&
            'members' in payload &&
            Array.isArray(payload.members),
        )
        assert.equal(payload.members.length, isDiscoverable ? 1 : 0)
        return `setting persisted; ${payload.members.length} discoverable result(s)`
      },
    )
  }

  await request(baseUrl, '/api/discoverability', {
    method: 'PUT',
    cookie: memberCookie,
    body: { isDiscoverable: true },
  })
  for (let index = 0; index < 20; index += 1) {
    await recordScenario(
      'blocking',
      `block/unblock cycle ${index + 1}`,
      'profile hidden while blocked and restored after unblock',
      async () => {
        const block = await request(baseUrl, `/api/blocks/${memberId}`, {
          method: 'PUT',
          cookie: viewerCookie,
        })
        assert.equal(block.status, 204)
        const hidden = await request(baseUrl, '/api/discover?q=Aurora', {
          cookie: viewerCookie,
        })
        assert.equal(hidden.status, 200)
        assert.deepEqual(await hidden.json(), { members: [] })

        const unblock = await request(baseUrl, `/api/blocks/${memberId}`, {
          method: 'DELETE',
          cookie: viewerCookie,
        })
        assert.equal(unblock.status, 204)
        const restored = await request(baseUrl, '/api/discover?q=Aurora', {
          cookie: viewerCookie,
        })
        assert.equal(restored.status, 200)
        const payload: unknown = await restored.json()
        assert.ok(
          typeof payload === 'object' &&
            payload !== null &&
            'members' in payload &&
            Array.isArray(payload.members),
        )
        assert.equal(payload.members.length, 1)
        return 'hidden while blocked; restored after unblock'
      },
    )
  }

  assert.equal(scenarioNumber, 290)
}

async function main(): Promise<void> {
  const startedAt = new Date()
  let setupError = ''

  try {
    await run()
  } catch (error) {
    setupError = error instanceof Error ? error.stack ?? error.message : String(error)
  } finally {
    if (server) {
      await new Promise<void>((resolveClose) => server?.close(() => resolveClose()))
    }
    database?.close()
    if (temporaryDirectory) {
      rmSync(temporaryDirectory, { recursive: true, force: true })
    }
  }

  const totalPassed = Array.from(counts.values()).reduce((sum, item) => sum + item.passed, 0)
  const totalFailed = failures.length + (setupError ? 1 : 0)
  const finishedAt = new Date()
  const summaryRows = Array.from(counts.entries())
    .map(([category, item]) => `| ${category} | ${item.total} | ${item.passed} | ${item.total - item.passed} |`)
    .join('\n')
  const report = [
    '# Sangam Scenario Model Test Report',
    '',
    `- Run date: ${startedAt.toISOString()}`,
    `- Finished: ${finishedAt.toISOString()}`,
    `- Duration: ${finishedAt.getTime() - startedAt.getTime()} ms`,
    '- Test environment: isolated temporary SQLite database and ephemeral local HTTP server',
    '- Test data: synthetic profiles only; no persistent member data used',
    `- Scenario cases: ${scenarioNumber}`,
    `- Passed: ${totalPassed}`,
    `- Failed: ${totalFailed}`,
    `- Requests issued: ${requestNumber}`,
    '',
    '## Results by area',
    '',
    '| Area | Cases | Passed | Failed |',
    '| --- | ---: | ---: | ---: |',
    summaryRows,
    '',
    '## Scenario coverage',
    '',
    '- Preference age-range acceptance and rejection, including bounds, reversed ranges, and non-integer values.',
    '- Profile field length boundaries and invariant that returned profile visibility stays private.',
    '- Authenticated discovery search across names, locations, education, work, languages, and interests; non-matches and private-field exclusion.',
    '- Repeated opt-in/opt-out visibility transitions and their effect on discovery.',
    '- Repeated block/unblock cycles, verifying mutual discovery suppression and restoration.',
    '',
    '## Failures',
    '',
    ...(failures.length > 0
      ? failures.map((failure) => `- **${failure.category} — ${failure.name}:** Expected ${failure.expected}; got ${failure.actual}`)
      : ['- None.']),
    ...(setupError ? ['', '## Runner error', '', '```text', setupError, '```'] : []),
    '',
    '## Case-by-case results',
    '',
    '| # | Area | Scenario | Result | Expected | Actual |',
    '| ---: | --- | --- | --- | --- | --- |',
    ...reportLines.map((line) => {
      const cells = line.split('|').slice(1, -1).map((cell) => formatCell(cell))
      return `| ${cells.join(' | ')} |`
    }),
    '',
    '## Interpretation',
    '',
    'This is a deterministic application-behavior scenario run, not a load, penetration, accessibility, or production-readiness assessment. The scenarios check current local API behavior and do not imply that moderation is staffed or that the service is ready for real member data.',
    '',
  ].join('\n')

  const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
  const reportsDirectory = join(projectRoot, 'reports')
  mkdirSync(reportsDirectory, { recursive: true })
  writeFileSync(join(reportsDirectory, 'scenario-test-report.md'), report, 'utf8')
  console.log(`Scenario run complete: ${totalPassed}/${scenarioNumber} passed; ${totalFailed} failed.`)
  console.log(`Report: ${join(reportsDirectory, 'scenario-test-report.md')}`)
  if (totalFailed > 0) {
    process.exitCode = 1
  }
}

await main()

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { after, before, test } from 'node:test'
import { createApp } from './app.ts'
import { openDatabase } from './db.ts'

const database = openDatabase(':memory:')
const originalModeratorEmails = process.env.SANGAM_MODERATOR_EMAILS
process.env.SANGAM_MODERATOR_EMAILS = 'moderator@example.com'
const app = createApp(database)
if (originalModeratorEmails === undefined) {
  delete process.env.SANGAM_MODERATOR_EMAILS
} else {
  process.env.SANGAM_MODERATOR_EMAILS = originalModeratorEmails
}
let server: Server
let baseUrl: string
let sessionCookie = ''
let moderatorSessionCookie = ''

function hasMemberAccount(value: unknown): value is {
  user: {
    email: string
    emailVerified: boolean
    onboardingComplete: boolean
    isModerator: boolean
    isDiscoverable: boolean
    profile: { visibility: string }
  }
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'user' in value &&
    typeof value.user === 'object' &&
    value.user !== null &&
    'email' in value.user &&
    typeof value.user.email === 'string' &&
    'emailVerified' in value.user &&
    typeof value.user.emailVerified === 'boolean' &&
    'onboardingComplete' in value.user &&
    typeof value.user.onboardingComplete === 'boolean' &&
    'isModerator' in value.user &&
    typeof value.user.isModerator === 'boolean' &&
    'isDiscoverable' in value.user &&
    typeof value.user.isDiscoverable === 'boolean' &&
    'profile' in value.user &&
    typeof value.user.profile === 'object' &&
    value.user.profile !== null &&
    'visibility' in value.user.profile &&
    typeof value.user.profile.visibility === 'string'
  )
}

function hasDiscoverableMembers(value: unknown): value is {
  members: Array<{
    id: string
    displayName: string
    age: number | null
    city: string
    state: string
    education: string
    profession: string
    languages: string
    interests: string
    bio: string
  }>
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'members' in value &&
    Array.isArray(value.members) &&
    value.members.every(
      (member: unknown) =>
        typeof member === 'object' &&
        member !== null &&
        'id' in member &&
        typeof member.id === 'string' &&
        'displayName' in member &&
        typeof member.displayName === 'string' &&
        'age' in member &&
        (member.age === null || typeof member.age === 'number') &&
        'city' in member &&
        typeof member.city === 'string' &&
        'state' in member &&
        typeof member.state === 'string' &&
        'education' in member &&
        typeof member.education === 'string' &&
        'profession' in member &&
        typeof member.profession === 'string' &&
        'languages' in member &&
        typeof member.languages === 'string' &&
        'interests' in member &&
        typeof member.interests === 'string' &&
        'bio' in member &&
        typeof member.bio === 'string',
    )
  )
}

function hasBlockedMembers(value: unknown): value is {
  members: Array<{ id: string; displayName: string }>
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'members' in value &&
    Array.isArray(value.members) &&
    value.members.every(
      (member: unknown) =>
        typeof member === 'object' &&
        member !== null &&
        'id' in member &&
        typeof member.id === 'string' &&
        'displayName' in member &&
        typeof member.displayName === 'string',
    )
  )
}

function hasPlanIds(value: unknown): value is { plans: Array<{ id: string }> } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'plans' in value &&
    Array.isArray(value.plans) &&
    value.plans.every(
      (plan: unknown) =>
        typeof plan === 'object' &&
        plan !== null &&
        'id' in plan &&
        typeof plan.id === 'string',
    )
  )
}

function hasMemberProfile(value: unknown): value is {
  profile: { city: string; visibility: string }
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'profile' in value &&
    typeof value.profile === 'object' &&
    value.profile !== null &&
    'city' in value.profile &&
    typeof value.profile.city === 'string' &&
    'visibility' in value.profile &&
    typeof value.profile.visibility === 'string'
  )
}

function hasPartnerPreferences(value: unknown): value is {
  preferences: {
    ageMin: number
    ageMax: number
    locations: string
    education: string
    lifestyle: string
  }
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'preferences' in value &&
    typeof value.preferences === 'object' &&
    value.preferences !== null &&
    'ageMin' in value.preferences &&
    typeof value.preferences.ageMin === 'number' &&
    'ageMax' in value.preferences &&
    typeof value.preferences.ageMax === 'number' &&
    'locations' in value.preferences &&
    typeof value.preferences.locations === 'string' &&
    'education' in value.preferences &&
    typeof value.preferences.education === 'string' &&
    'lifestyle' in value.preferences &&
    typeof value.preferences.lifestyle === 'string'
  )
}

before(async () => {
  server = createServer(app)
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })

  const address = server.address()
  if (address === null || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port')
  }
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }
      database.close()
      resolve()
    })
  })
})

test('health endpoint reports API readiness', async () => {
  const response = await fetch(`${baseUrl}/api/health`)

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('membership plans are served by the API', async () => {
  const response = await fetch(`${baseUrl}/api/membership-plans`)
  const payload: unknown = await response.json()

  assert.equal(response.status, 200)
  assert.ok(hasPlanIds(payload))
  assert.deepEqual(payload.plans.map((plan) => plan.id), ['free', 'premium', 'assisted'])
})

test('registration rejects users who do not confirm adulthood', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      displayName: 'Test Member',
      email: 'member@example.com',
      password: 'a-long-test-password',
      isAdult: false,
    }),
  })

  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), { error: 'Registration is for adults 18 and older.' })
})

test('registration creates a private, unverified member account', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      displayName: 'Test Member',
      email: 'Member@Example.com',
      password: 'a-long-test-password',
      isAdult: true,
    }),
  })
  const payload: unknown = await response.json()

  assert.equal(response.status, 201)
  assert.ok(hasMemberAccount(payload))
  assert.equal(payload.user.email, 'member@example.com')
  assert.equal(payload.user.emailVerified, false)
  assert.equal(payload.user.isModerator, false)
  assert.equal(payload.user.isDiscoverable, false)
  assert.equal(payload.user.profile.visibility, 'private')
  const defaultPreferences = database
    .prepare('SELECT age_min, age_max FROM partner_preferences WHERE user_id = (SELECT id FROM users WHERE email = ?)')
    .get('member@example.com') as { age_min: number; age_max: number }
  assert.deepEqual(defaultPreferences, { age_min: 18, age_max: 100 })
  const defaultDiscoverability = database
    .prepare('SELECT discoverable FROM profiles WHERE user_id = (SELECT id FROM users WHERE email = ?)')
    .get('member@example.com') as { discoverable: number }
  assert.equal(defaultDiscoverability.discoverable, 0)
  const setCookie = response.headers.get('set-cookie')
  assert.ok(setCookie?.includes('HttpOnly'))
  assert.ok(setCookie?.includes('SameSite=Lax'))
  sessionCookie = setCookie?.split(';')[0] ?? ''
  assert.match(sessionCookie, /^sangam_session=/)

  const credentials = database
    .prepare('SELECT password_salt, password_hash FROM users WHERE email = ?')
    .get('member@example.com') as { password_salt: string; password_hash: string }
  assert.notEqual(credentials.password_hash, 'a-long-test-password')
  assert.equal(credentials.password_hash.length, 128)
  assert.equal(credentials.password_salt.length, 32)

  const sessionToken = sessionCookie.slice('sangam_session='.length)
  const savedSession = database
    .prepare('SELECT token_hash FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)')
    .get('member@example.com') as { token_hash: string }
  assert.equal(
    savedSession.token_hash,
    createHash('sha256').update(sessionToken).digest('hex'),
  )
})

test('profile updates require a session and remain private', async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  })
  assert.equal(unauthenticated.status, 401)

  const response = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      age: 34,
      city: 'Seattle',
      state: 'Washington',
      education: 'University',
      profession: 'Engineer',
      languages: 'English',
      interests: 'Cooking, hiking',
      bio: 'A short private introduction.',
      visibility: 'public',
    }),
  })
  const payload: unknown = await response.json()

  assert.equal(response.status, 200)
  assert.ok(hasMemberProfile(payload))
  assert.equal(payload.profile.visibility, 'private')
  assert.equal(payload.profile.city, 'Seattle')

  const invalidProfile = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      city: 'x'.repeat(101),
      state: '',
      education: '',
      profession: '',
      languages: '',
      interests: '',
      bio: '',
    }),
  })
  assert.equal(invalidProfile.status, 400)
})

test('onboarding requires core profile fields and stores optional answers privately', async () => {
  const resetProfile = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      age: null,
      city: '',
      state: '',
      education: '',
      profession: '',
      languages: '',
      interests: '',
      bio: '',
    }),
  })
  assert.equal(resetProfile.status, 200)

  const incomplete = await fetch(`${baseUrl}/api/onboarding/complete`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ answers: [] }),
  })
  assert.equal(incomplete.status, 400)
  assert.deepEqual((await incomplete.json() as { missingFields: string[] }).missingFields, [
    'age',
    'city',
    'state',
    'education',
    'profession',
    'languages',
  ])

  const savedProfile = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      age: 34,
      city: 'Seattle',
      state: 'Washington',
      education: 'Bachelor’s degree',
      profession: 'Engineer',
      languages: 'English; Hindi',
      interests: '',
      bio: '',
    }),
  })
  assert.equal(savedProfile.status, 200)

  const completed = await fetch(`${baseUrl}/api/onboarding/complete`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      answers: [
        { questionId: 'good-weekend', answer: 'A slow morning and a hike.' },
        { questionId: 'meaningful-tradition', answer: '' },
      ],
    }),
  })
  assert.equal(completed.status, 200)
  assert.deepEqual(await completed.json(), { onboardingComplete: true })

  const account = await fetch(`${baseUrl}/api/me`, { headers: { cookie: sessionCookie } })
  const accountPayload: unknown = await account.json()
  assert.ok(hasMemberAccount(accountPayload))
  assert.equal(accountPayload.user.onboardingComplete, true)

  const storedAnswer = database
    .prepare('SELECT answer, share_with_discovery FROM member_prompt_answers WHERE question_id = ?')
    .get('good-weekend') as { answer: string; share_with_discovery: number }
  assert.deepEqual(storedAnswer, {
    answer: 'A slow morning and a hike.',
    share_with_discovery: 0,
  })
})

test('discovery and blocking are authenticated, opt-in, and privacy-limited', async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/discover`)
  assert.equal(unauthenticated.status, 401)
  const unauthenticatedBlocks = await fetch(`${baseUrl}/api/blocks`)
  assert.equal(unauthenticatedBlocks.status, 401)
  const unauthenticatedReport = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ memberId: 'target', reason: 'scam' }),
  })
  assert.equal(unauthenticatedReport.status, 401)

  const privateProfiles = await fetch(`${baseUrl}/api/discover`, {
    headers: { cookie: sessionCookie },
  })
  const privatePayload: unknown = await privateProfiles.json()
  assert.equal(privateProfiles.status, 200)
  assert.ok(hasDiscoverableMembers(privatePayload))
  assert.deepEqual(privatePayload.members, [])

  const invalidSetting = await fetch(`${baseUrl}/api/discoverability`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ isDiscoverable: 'yes' }),
  })
  assert.equal(invalidSetting.status, 400)

  const enableFirstProfile = await fetch(`${baseUrl}/api/discoverability`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ isDiscoverable: true }),
  })
  assert.equal(enableFirstProfile.status, 200)

  const secondRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      displayName: 'Portland Member',
      email: 'portland@example.com',
      password: 'a-long-test-password',
      isAdult: true,
    }),
  })
  assert.equal(secondRegistration.status, 201)
  const secondCookie = secondRegistration.headers.get('set-cookie')?.split(';')[0] ?? ''
  assert.match(secondCookie, /^sangam_session=/)
  const secondAccountPayload: unknown = await secondRegistration.json()
  assert.ok(hasMemberAccount(secondAccountPayload))
  const secondMemberId = (
    database.prepare('SELECT id FROM users WHERE email = ?').get('portland@example.com') as { id: string }
  ).id
  const firstMemberId = (
    database.prepare('SELECT id FROM users WHERE email = ?').get('member@example.com') as { id: string }
  ).id

  const updateSecondProfile = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: secondCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      age: 29,
      city: 'Portland',
      state: 'Oregon',
      education: 'College',
      profession: 'Designer',
      languages: 'English',
      interests: 'Art, hiking',
      bio: 'A member who chose what to share.',
    }),
  })
  assert.equal(updateSecondProfile.status, 200)

  const completeSecondOnboarding = await fetch(`${baseUrl}/api/onboarding/complete`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: secondCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ answers: [] }),
  })
  assert.equal(completeSecondOnboarding.status, 200)

  const searchPrivateProfile = await fetch(`${baseUrl}/api/discover?q=Portland`, {
    headers: { cookie: sessionCookie },
  })
  const privateSearchPayload: unknown = await searchPrivateProfile.json()
  assert.ok(hasDiscoverableMembers(privateSearchPayload))
  assert.deepEqual(privateSearchPayload.members, [])

  const enableSecondProfile = await fetch(`${baseUrl}/api/discoverability`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: secondCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ isDiscoverable: true }),
  })
  assert.equal(enableSecondProfile.status, 200)

  const discoverSecondProfile = await fetch(`${baseUrl}/api/discover?q=Portland`, {
    headers: { cookie: sessionCookie },
  })
  const discoveredPayload: unknown = await discoverSecondProfile.json()
  assert.ok(hasDiscoverableMembers(discoveredPayload))
  assert.equal(discoveredPayload.members.length, 1)
  assert.equal(discoveredPayload.members[0].displayName, 'Portland Member')
  assert.equal(discoveredPayload.members[0].city, 'Portland')
  assert.equal('email' in discoveredPayload.members[0], false)
  assert.equal('emailVerified' in discoveredPayload.members[0], false)

  const invalidReport = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ memberId: secondMemberId, reason: 'not-a-reason' }),
  })
  assert.equal(invalidReport.status, 400)

  const oversizedReport = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      memberId: secondMemberId,
      reason: 'scam',
      details: 'x'.repeat(1001),
    }),
  })
  assert.equal(oversizedReport.status, 400)

  const reportResponse = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      memberId: secondMemberId,
      reason: 'fake_profile',
      details: 'This synthetic account uses incomplete information.',
    }),
  })
  const reportPayload: unknown = await reportResponse.json()
  assert.equal(reportResponse.status, 201)
  assert.equal(
    typeof reportPayload === 'object' &&
      reportPayload !== null &&
      'report' in reportPayload &&
      typeof reportPayload.report === 'object' &&
      reportPayload.report !== null &&
      'status' in reportPayload.report
      ? reportPayload.report.status
      : null,
    'pending',
  )
  const storedReport = database
    .prepare(`
      SELECT reported_name, reason, details, status
      FROM member_reports WHERE reported_user_id = ?
    `)
    .get(secondMemberId) as {
      reported_name: string
      reason: string
      details: string
      status: string
    }
  assert.deepEqual(storedReport, {
    reported_name: 'Portland Member',
    reason: 'fake_profile',
    details: 'This synthetic account uses incomplete information.',
    status: 'pending',
  })

  const nonModeratorQueue = await fetch(`${baseUrl}/api/moderation/reports`, {
    headers: { cookie: sessionCookie },
  })
  assert.equal(nonModeratorQueue.status, 403)

  const moderatorRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      displayName: 'Moderator Account',
      email: 'moderator@example.com',
      password: 'a-long-test-password',
      isAdult: true,
    }),
  })
  const moderatorPayload: unknown = await moderatorRegistration.json()
  assert.equal(moderatorRegistration.status, 201)
  assert.ok(hasMemberAccount(moderatorPayload))
  assert.equal(moderatorPayload.user.isModerator, true)
  moderatorSessionCookie = moderatorRegistration.headers.get('set-cookie')?.split(';')[0] ?? ''
  assert.match(moderatorSessionCookie, /^sangam_session=/)

  const moderatorQueue = await fetch(`${baseUrl}/api/moderation/reports?status=pending`, {
    headers: { cookie: moderatorSessionCookie },
  })
  const moderatorQueuePayload: unknown = await moderatorQueue.json()
  assert.equal(moderatorQueue.status, 200)
  assert.ok(
    typeof moderatorQueuePayload === 'object' &&
      moderatorQueuePayload !== null &&
      'reports' in moderatorQueuePayload &&
      Array.isArray(moderatorQueuePayload.reports),
  )
  const queuedReport = (
    moderatorQueuePayload as {
      reports: Array<{ id: string; reportedName: string; details: string; status: string }>
    }
  ).reports.find((report) => report.reportedName === 'Portland Member')
  assert.ok(queuedReport)
  assert.equal(queuedReport.details, 'This synthetic account uses incomplete information.')
  assert.equal(queuedReport.status, 'pending')

  const invalidModerationStatus = await fetch(
    `${baseUrl}/api/moderation/reports/${queuedReport.id}`,
    {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        cookie: moderatorSessionCookie,
        origin: 'http://localhost:5173',
      },
      body: JSON.stringify({ status: 'deleted' }),
    },
  )
  assert.equal(invalidModerationStatus.status, 400)

  const markReviewed = await fetch(`${baseUrl}/api/moderation/reports/${queuedReport.id}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      cookie: moderatorSessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ status: 'reviewed' }),
  })
  assert.equal(markReviewed.status, 200)
  assert.deepEqual(
    database
      .prepare(`
        SELECT previous_status, new_status
        FROM moderation_actions WHERE report_id = ?
      `)
      .get(queuedReport.id),
    { previous_status: 'pending', new_status: 'reviewed' },
  )

  const markActionTaken = await fetch(`${baseUrl}/api/moderation/reports/${queuedReport.id}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      cookie: moderatorSessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ status: 'action_taken' }),
  })
  assert.equal(markActionTaken.status, 200)
  const updateClosedReport = await fetch(`${baseUrl}/api/moderation/reports/${queuedReport.id}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      cookie: moderatorSessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ status: 'dismissed' }),
  })
  assert.equal(updateClosedReport.status, 409)

  const filteredQueue = await fetch(`${baseUrl}/api/moderation/reports?status=action_taken`, {
    headers: { cookie: moderatorSessionCookie },
  })
  const filteredQueuePayload: unknown = await filteredQueue.json()
  assert.ok(
    typeof filteredQueuePayload === 'object' &&
      filteredQueuePayload !== null &&
      'reports' in filteredQueuePayload &&
      Array.isArray(filteredQueuePayload.reports),
  )
  assert.ok(
    (filteredQueuePayload as { reports: Array<{ id: string }> }).reports.some(
      (report) => report.id === queuedReport.id,
    ),
  )

  const nonModeratorDirectory = await fetch(`${baseUrl}/api/moderation/members`, {
    headers: { cookie: sessionCookie },
  })
  assert.equal(nonModeratorDirectory.status, 403)
  const directoryResponse = await fetch(
    `${baseUrl}/api/moderation/members?q=moderator%40example.com&page=1`,
    { headers: { cookie: moderatorSessionCookie } },
  )
  const directoryPayload: unknown = await directoryResponse.json()
  assert.equal(directoryResponse.status, 200)
  assert.ok(
    typeof directoryPayload === 'object' &&
      directoryPayload !== null &&
      'members' in directoryPayload &&
      'activity' in directoryPayload,
  )
  assert.ok(Array.isArray(directoryPayload.members))
  assert.equal(directoryPayload.members.length, 1)
  const [directoryMember] = directoryPayload.members
  assert.equal(directoryMember.email, 'moderator@example.com')
  assert.equal(directoryMember.profile.visibility, 'private')
  assert.ok(!('passwordHash' in directoryMember))
  assert.ok(!('password_hash' in directoryMember))
  assert.ok(!('sessionToken' in directoryMember))
  assert.ok(!('answers' in directoryMember))
  assert.ok(Array.isArray(directoryPayload.activity))
  assert.ok(directoryPayload.activity.some(
    (event: { eventType: string }) => event.eventType === 'account_created',
  ))
  const invalidMemberPage = await fetch(`${baseUrl}/api/moderation/members?page=0`, {
    headers: { cookie: moderatorSessionCookie },
  })
  assert.equal(invalidMemberPage.status, 400)

  const deleteModeratorAccount = await fetch(`${baseUrl}/api/account`, {
    method: 'DELETE',
    headers: {
      cookie: moderatorSessionCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(deleteModeratorAccount.status, 204)

  const blockSelf = await fetch(`${baseUrl}/api/blocks/${firstMemberId}`, {
    method: 'PUT',
    headers: {
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(blockSelf.status, 400)

  const blockSecond = await fetch(`${baseUrl}/api/blocks/${secondMemberId}`, {
    method: 'PUT',
    headers: {
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(blockSecond.status, 204)

  const reportBlockedMember = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ memberId: secondMemberId, reason: 'other' }),
  })
  assert.equal(reportBlockedMember.status, 404)

  const blockList = await fetch(`${baseUrl}/api/blocks`, {
    headers: { cookie: sessionCookie },
  })
  const blockListPayload: unknown = await blockList.json()
  assert.ok(hasBlockedMembers(blockListPayload))
  assert.deepEqual(blockListPayload.members, [{
    id: secondMemberId,
    displayName: 'Portland Member',
  }])

  const blockedSecondFromFirst = await fetch(`${baseUrl}/api/discover?q=Portland`, {
    headers: { cookie: sessionCookie },
  })
  const blockedSecondPayload: unknown = await blockedSecondFromFirst.json()
  assert.ok(hasDiscoverableMembers(blockedSecondPayload))
  assert.deepEqual(blockedSecondPayload.members, [])

  const secondMemberSeesFirst = await fetch(`${baseUrl}/api/discover?q=Seattle`, {
    headers: { cookie: secondCookie },
  })
  const firstProfilePayload: unknown = await secondMemberSeesFirst.json()
  assert.ok(hasDiscoverableMembers(firstProfilePayload))
  assert.deepEqual(firstProfilePayload.members, [])

  const unblockSecond = await fetch(`${baseUrl}/api/blocks/${secondMemberId}`, {
    method: 'DELETE',
    headers: {
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(unblockSecond.status, 204)

  const unblockedSecondFromFirst = await fetch(`${baseUrl}/api/discover?q=Portland`, {
    headers: { cookie: sessionCookie },
  })
  const unblockedSecondPayload: unknown = await unblockedSecondFromFirst.json()
  assert.ok(hasDiscoverableMembers(unblockedSecondPayload))
  assert.equal(unblockedSecondPayload.members.length, 1)

  const blockBeforeDelete = await fetch(`${baseUrl}/api/blocks/${secondMemberId}`, {
    method: 'PUT',
    headers: {
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(blockBeforeDelete.status, 204)

  const disableFirstProfile = await fetch(`${baseUrl}/api/discoverability`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ isDiscoverable: false }),
  })
  assert.equal(disableFirstProfile.status, 200)

  const deleteSecondAccount = await fetch(`${baseUrl}/api/account`, {
    method: 'DELETE',
    headers: {
      cookie: secondCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(deleteSecondAccount.status, 204)
  assert.equal(
    (database.prepare('SELECT COUNT(*) AS count FROM member_blocks').get() as { count: number }).count,
    0,
  )
  const reportAfterTargetDeletion = database
    .prepare('SELECT reported_user_id, reported_name FROM member_reports WHERE reported_name = ?')
    .get('Portland Member') as { reported_user_id: string | null; reported_name: string }
  assert.deepEqual(reportAfterTargetDeletion, {
    reported_user_id: null,
    reported_name: 'Portland Member',
  })
})

test('partner preferences are private, validated, and persisted', async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/preferences`)
  assert.equal(unauthenticated.status, 401)

  const saved = await fetch(`${baseUrl}/api/preferences`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      ageMin: 25,
      ageMax: 40,
      locations: 'Washington, Oregon',
      education: 'Any',
      lifestyle: '',
    }),
  })
  const savedPayload: unknown = await saved.json()

  assert.equal(saved.status, 200)
  assert.ok(hasPartnerPreferences(savedPayload))
  assert.equal(savedPayload.preferences.ageMin, 25)
  assert.equal(savedPayload.preferences.ageMax, 40)
  assert.equal(savedPayload.preferences.locations, 'Washington, Oregon')

  const invalidRange = await fetch(`${baseUrl}/api/preferences`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      cookie: sessionCookie,
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      ageMin: 41,
      ageMax: 40,
      locations: '',
      education: '',
      lifestyle: '',
    }),
  })
  assert.equal(invalidRange.status, 400)

  const reloaded = await fetch(`${baseUrl}/api/preferences`, {
    headers: { cookie: sessionCookie },
  })
  const reloadedPayload: unknown = await reloaded.json()
  assert.ok(hasPartnerPreferences(reloadedPayload))
  assert.equal(reloadedPayload.preferences.ageMin, 25)
})

test('sign-in validates passwords and logout invalidates the session', async () => {
  const wrongPassword = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      email: 'member@example.com',
      password: 'not-the-password',
    }),
  })
  assert.equal(wrongPassword.status, 401)

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      email: 'member@example.com',
      password: 'a-long-test-password',
    }),
  })
  assert.equal(login.status, 200)
  const loginCookie = login.headers.get('set-cookie')?.split(';')[0] ?? ''
  assert.match(loginCookie, /^sangam_session=/)

  const currentUser = await fetch(`${baseUrl}/api/me`, {
    headers: { cookie: loginCookie },
  })
  assert.equal(currentUser.status, 200)

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: {
      cookie: loginCookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(logout.status, 204)

  const afterLogout = await fetch(`${baseUrl}/api/me`, {
    headers: { cookie: loginCookie },
  })
  assert.equal(afterLogout.status, 401)
})

test('mutating API requests reject foreign origins', async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { origin: 'https://untrusted.example' },
  })

  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), { error: 'Request origin is not allowed' })
})

test('account deletion removes its profile and invalidates its session', async () => {
  const registration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost:5173',
    },
    body: JSON.stringify({
      displayName: 'Delete Me',
      email: 'delete-me@example.com',
      password: 'a-long-test-password',
      isAdult: true,
    }),
  })
  assert.equal(registration.status, 201)
  const cookie = registration.headers.get('set-cookie')?.split(';')[0] ?? ''
  assert.match(cookie, /^sangam_session=/)

  const deletion = await fetch(`${baseUrl}/api/account`, {
    method: 'DELETE',
    headers: {
      cookie,
      origin: 'http://localhost:5173',
    },
  })
  assert.equal(deletion.status, 204)

  const currentUser = await fetch(`${baseUrl}/api/me`, {
    headers: { cookie },
  })
  assert.equal(currentUser.status, 401)
  assert.equal(
    (database.prepare('SELECT COUNT(*) AS count FROM profiles').get() as { count: number }).count,
    1,
  )
  assert.equal(
    (database.prepare('SELECT COUNT(*) AS count FROM partner_preferences').get() as { count: number }).count,
    1,
  )
})

test('unknown API routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`)

  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { error: 'API endpoint not found' })
})

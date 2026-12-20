import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import express, { type NextFunction, type Request, type Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import type {
  MemberAccount,
  MemberProfile,
  MemberProfileResponse,
  DiscoverableMember,
  DiscoverableMembersResponse,
  DiscoverabilityResponse,
  BlockedMember,
  BlockedMembersResponse,
  MemberReportReason,
  MemberReportResponse,
  MemberActivityType,
  MemberActivityEvent,
  AgeVerificationStatus,
  ModerationMember,
  ModerationMembersResponse,
  ModerationReport,
  ModerationReportStatus,
  ModerationReportsResponse,
  ModerationReportStatusResponse,
  MembershipPlansResponse,
  OnboardingAnswer,
  OnboardingCompletionResponse,
  PartnerPreferences,
  PartnerPreferencesResponse,
} from '../shared/api.ts'
import { onboardingQuestions } from '../shared/onboarding.ts'
import { membershipPlans } from './data/membership-plans.ts'
import type { openDatabase } from './db.ts'

type AppDatabase = ReturnType<typeof openDatabase>

interface UserRow {
  id: string
  email: string
  display_name: string
  password_salt: string
  password_hash: string
  email_verified_at: string | null
}

interface MemberRow extends UserRow, MemberProfile {
  user_id: string
  discoverable: number
  onboarding_complete: number
}

interface ProfileInput {
  age: number | null
  city: string
  state: string
  education: string
  profession: string
  languages: string
  interests: string
  bio: string
}

interface PartnerPreferencesInput {
  ageMin: number
  ageMax: number
  locations: string
  education: string
  lifestyle: string
}

const SESSION_COOKIE = 'sangam_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const SCRYPT_OPTIONS = { N: 32_768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const DUMMY_SALT = Buffer.alloc(16)
const DUMMY_HASH = Buffer.alloc(64)
const PROFILE_TEXT_FIELDS = [
  'city',
  'state',
  'education',
  'profession',
  'languages',
  'interests',
  'bio',
] satisfies Array<Exclude<keyof ProfileInput, 'age'>>
const PROFILE_FIELD_LIMITS: Record<(typeof PROFILE_TEXT_FIELDS)[number], number> = {
  city: 100,
  state: 50,
  education: 120,
  profession: 120,
  languages: 200,
  interests: 400,
  bio: 600,
}
const REPORT_REASONS = [
  'harassment',
  'scam',
  'inappropriate',
  'fake_profile',
  'other',
] as const satisfies readonly MemberReportReason[]
const ONBOARDING_QUESTION_IDS = new Set<string>(onboardingQuestions.map(({ id }) => id))

function configuredModeratorEmails(): Set<string> {
  return new Set(
    (process.env.SANGAM_MODERATOR_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  )
}

function isReportReason(value: unknown): value is MemberReportReason {
  return typeof value === 'string' && REPORT_REASONS.some((reason) => reason === value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function parseOnboardingAnswers(value: unknown): OnboardingAnswer[] | null {
  if (!Array.isArray(value) || value.length > onboardingQuestions.length) {
    return null
  }

  const seen = new Set<string>()
  const answers: OnboardingAnswer[] = []
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.questionId !== 'string' ||
      !ONBOARDING_QUESTION_IDS.has(item.questionId) ||
      typeof item.answer !== 'string' ||
      item.answer.length > 1000 ||
      seen.has(item.questionId)
    ) {
      return null
    }

    seen.add(item.questionId)
    const answer = item.answer.trim()
    if (answer) {
      answers.push({ questionId: item.questionId, answer })
    }
  }

  return answers
}

function hashPassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, SCRYPT_OPTIONS, (error, derivedKey) => {
      if (error) {
        reject(error)
        return
      }
      resolve(derivedKey)
    })
  })
}

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function recordMemberActivity(
  database: AppDatabase,
  userId: string,
  eventType: MemberActivityType,
  createdAt: string,
): void {
  database
    .prepare('INSERT INTO member_activity (id, user_id, event_type, created_at) VALUES (?, ?, ?, ?)')
    .run(randomUUID(), userId, eventType, createdAt)
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.get('cookie')
  if (!cookieHeader) {
    return null
  }

  for (const cookie of cookieHeader.split(';')) {
    const [cookieName, ...valueParts] = cookie.trim().split('=')
    if (cookieName === name) {
      return valueParts.join('=') || null
    }
  }

  return null
}

function readMemberAccount(
  database: AppDatabase,
  userId: string,
  moderatorEmails: ReadonlySet<string> = configuredModeratorEmails(),
): MemberAccount | null {
  const row = database
    .prepare(`
      SELECT users.id, users.email, users.display_name, users.email_verified_at,
        users.onboarding_complete,
        profiles.user_id, profiles.age, profiles.city, profiles.state, profiles.education,
        profiles.profession, profiles.languages, profiles.interests, profiles.bio,
        profiles.visibility, profiles.discoverable
      FROM users
      JOIN profiles ON profiles.user_id = users.id
      WHERE users.id = ?
    `)
    .get(userId) as MemberRow | undefined

  if (!row) {
    return null
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    emailVerified: row.email_verified_at !== null,
    onboardingComplete: row.onboarding_complete === 1,
    isModerator: moderatorEmails.has(row.email.toLowerCase()),
    isDiscoverable: row.discoverable === 1,
    profile: {
      age: row.age,
      city: row.city,
      state: row.state,
      education: row.education,
      profession: row.profession,
      languages: row.languages,
      interests: row.interests,
      bio: row.bio,
      visibility: row.visibility,
    },
  }
}

function readPartnerPreferences(
  database: AppDatabase,
  userId: string,
): PartnerPreferences | null {
  const preferences = database
    .prepare(`
      SELECT age_min AS ageMin, age_max AS ageMax, locations, education, lifestyle
      FROM partner_preferences WHERE user_id = ?
    `)
    .get(userId) as PartnerPreferences | undefined

  return preferences ?? null
}

function readAuthenticatedAccount(
  database: AppDatabase,
  request: Request,
  moderatorEmails: ReadonlySet<string> = configuredModeratorEmails(),
): MemberAccount | null {
  const token = getCookie(request, SESSION_COOKIE)
  if (!token) {
    return null
  }

  const tokenHash = hashSessionToken(token)
  const session = database
    .prepare(`
      SELECT user_id FROM sessions
      WHERE token_hash = ? AND expires_at > ?
    `)
    .get(tokenHash, new Date().toISOString()) as { user_id: string } | undefined

  if (!session) {
    return null
  }

  return readMemberAccount(database, session.user_id, moderatorEmails)
}

function setSessionCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  })
}

function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
}

function parseProfileInput(value: unknown): ProfileInput | null {
  if (!isRecord(value)) {
    return null
  }

  const profile: ProfileInput = {
    age: null,
    city: '',
    state: '',
    education: '',
    profession: '',
    languages: '',
    interests: '',
    bio: '',
  }

  const ageValue = value.age
  if (
    ageValue !== undefined &&
    ageValue !== null &&
    (typeof ageValue !== 'number' || !Number.isInteger(ageValue) || ageValue < 18 || ageValue > 100)
  ) {
    return null
  }
  profile.age = typeof ageValue === 'number' ? ageValue : null

  for (const field of PROFILE_TEXT_FIELDS) {
    const fieldValue = value[field]
    if (typeof fieldValue !== 'string') {
      return null
    }

    const normalized = fieldValue.trim()
    if (normalized.length > PROFILE_FIELD_LIMITS[field]) {
      return null
    }
    profile[field] = normalized
  }

  return profile
}

function parsePartnerPreferencesInput(value: unknown): PartnerPreferencesInput | null {
  if (!isRecord(value)) {
    return null
  }

  const { ageMin, ageMax, locations, education, lifestyle } = value
  if (
    typeof ageMin !== 'number' ||
    !Number.isInteger(ageMin) ||
    ageMin < 18 ||
    ageMin > 100 ||
    typeof ageMax !== 'number' ||
    !Number.isInteger(ageMax) ||
    ageMax < ageMin ||
    ageMax > 100 ||
    typeof locations !== 'string' ||
    locations.trim().length > 250 ||
    typeof education !== 'string' ||
    education.trim().length > 160 ||
    typeof lifestyle !== 'string' ||
    lifestyle.trim().length > 250
  ) {
    return null
  }

  return {
    ageMin,
    ageMax,
    locations: locations.trim(),
    education: education.trim(),
    lifestyle: lifestyle.trim(),
  }
}

export function createApp(database: AppDatabase) {
  const app = express()
  const allowedOrigin = new URL(process.env.APP_ORIGIN ?? 'http://localhost:5173').origin
  const moderatorEmails = configuredModeratorEmails()
  const readAccount = (request: Request): MemberAccount | null =>
    readAuthenticatedAccount(database, request, moderatorEmails)

  function isModerator(request: Request): MemberAccount | null {
    const user = readAccount(request)
    if (!user || !moderatorEmails.has(user.email.toLowerCase())) {
      return null
    }
    return user
  }

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(express.json({ limit: '12kb', strict: true }))
  app.use('/api', (request, response, next) => {
    const origin = request.get('origin')
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)

    if (isMutation && origin && origin !== allowedOrigin) {
      response.status(403).json({ error: 'Request origin is not allowed' })
      return
    }

    next()
  })
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  )
  app.use(
    '/api/auth',
    rateLimit({
      windowMs: 15 * 60_000,
      limit: 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  )
  app.use(
    '/api/reports',
    rateLimit({
      windowMs: 60 * 60_000,
      limit: 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  )

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  app.get('/api/membership-plans', (_request, response) => {
    const payload: MembershipPlansResponse = { plans: membershipPlans }
    response.status(200).json(payload)
  })

  app.post('/api/auth/register', async (request, response, next) => {
    const body: unknown = request.body
    if (
      !isRecord(body) ||
      typeof body.email !== 'string' ||
      typeof body.password !== 'string' ||
      typeof body.displayName !== 'string'
    ) {
      response.status(400).json({ error: 'Complete all required fields.' })
      return
    }

    const email = body.email.trim().toLowerCase()
    const displayName = body.displayName.trim()
    const password = body.password

    if (!isValidEmail(email)) {
      response.status(400).json({ error: 'Enter a valid email address.' })
      return
    }
    if (displayName.length < 2 || displayName.length > 50) {
      response.status(400).json({ error: 'Name must be between 2 and 50 characters.' })
      return
    }
    if (password.length < 12 || password.length > 128) {
      response.status(400).json({ error: 'Password must be between 12 and 128 characters.' })
      return
    }
    if (body.isAdult !== true) {
      response.status(403).json({ error: 'Registration is for adults 18 and older.' })
      return
    }

    try {
      const userId = randomUUID()
      const salt = randomBytes(16)
      const passwordHash = await hashPassword(password, salt)
      const sessionToken = randomBytes(32).toString('base64url')
      const now = new Date().toISOString()
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
      const createAccount = database.transaction(() => {
        database
          .prepare(`
            INSERT INTO users
              (id, email, display_name, password_salt, password_hash, adult_confirmed, created_at)
            VALUES (?, ?, ?, ?, ?, 1, ?)
          `)
          .run(userId, email, displayName, salt.toString('hex'), passwordHash.toString('hex'), now)
        database
          .prepare(`
            INSERT INTO profiles (user_id, visibility, updated_at)
            VALUES (?, 'private', ?)
          `)
          .run(userId, now)
        database
          .prepare(`
            INSERT INTO partner_preferences (user_id, updated_at)
            VALUES (?, ?)
          `)
          .run(userId, now)
        database
          .prepare(`
            INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
            VALUES (?, ?, ?, ?)
          `)
          .run(hashSessionToken(sessionToken), userId, expiresAt, now)
        recordMemberActivity(database, userId, 'account_created', now)
      })

      createAccount()
      const user = readMemberAccount(database, userId, moderatorEmails)
      if (!user) {
        throw new Error('Registered account could not be loaded')
      }

      setSessionCookie(response, sessionToken)
      response.status(201).json({ user })
    } catch (error) {
      if (error instanceof Error && error.message.includes('UNIQUE constraint failed: users.email')) {
        response.status(409).json({ error: 'An account with that email may already exist.' })
        return
      }
      next(error)
    }
  })

  app.post('/api/auth/login', async (request, response, next) => {
    const body: unknown = request.body
    if (
      !isRecord(body) ||
      typeof body.email !== 'string' ||
      typeof body.password !== 'string' ||
      !isValidEmail(body.email.trim().toLowerCase()) ||
      body.password.length > 128
    ) {
      response.status(400).json({ error: 'Enter a valid email address and password.' })
      return
    }

    const email = body.email.trim().toLowerCase()
    const user = database
      .prepare(`
        SELECT id, email, display_name, password_salt, password_hash, email_verified_at
        FROM users WHERE email = ?
      `)
      .get(email) as UserRow | undefined

    try {
      const salt = user ? Buffer.from(user.password_salt, 'hex') : DUMMY_SALT
      const expectedHash = user ? Buffer.from(user.password_hash, 'hex') : DUMMY_HASH
      const actualHash = await hashPassword(body.password, salt)
      const passwordMatches =
        actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash)

      if (!user || !passwordMatches) {
        response.status(401).json({ error: 'Email or password is incorrect.' })
        return
      }

      const sessionToken = randomBytes(32).toString('base64url')
      const now = new Date().toISOString()
      const createSession = database.transaction(() => {
        database
          .prepare(`
            INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
            VALUES (?, ?, ?, ?)
          `)
          .run(
            hashSessionToken(sessionToken),
            user.id,
            new Date(Date.now() + SESSION_TTL_MS).toISOString(),
            now,
          )
        database.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, user.id)
        recordMemberActivity(database, user.id, 'sign_in', now)
      })
      createSession()
      const account = readMemberAccount(database, user.id, moderatorEmails)
      if (!account) {
        throw new Error('Authenticated account could not be loaded')
      }

      setSessionCookie(response, sessionToken)
      response.status(200).json({ user: account })
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/auth/logout', (request, response) => {
    const token = getCookie(request, SESSION_COOKIE)
    if (token) {
      database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token))
    }
    clearSessionCookie(response)
    response.status(204).end()
  })

  app.get('/api/me', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to continue.' })
      return
    }
    response.status(200).json({ user })
  })

  app.post('/api/onboarding/complete', (request, response) => {
    const user = readAuthenticatedAccount(database, request, moderatorEmails)
    if (!user) {
      response.status(401).json({ error: 'Sign in to complete your profile.' })
      return
    }

    const answers = isRecord(request.body)
      ? parseOnboardingAnswers(request.body.answers)
      : null
    if (!answers) {
      response.status(400).json({ error: 'Check the getting-to-know-you answers and try again.' })
      return
    }

    const missingFields = [
      user.profile.age === null ? 'age' : '',
      user.profile.city.trim() ? '' : 'city',
      user.profile.state.trim() ? '' : 'state',
      user.profile.education.trim() ? '' : 'education',
      user.profile.profession.trim() ? '' : 'profession',
      user.profile.languages.trim() ? '' : 'languages',
    ].filter(Boolean)

    if (missingFields.length > 0) {
      response.status(400).json({
        error: `Complete these profile fields before continuing: ${missingFields.join(', ')}.`,
        missingFields,
      })
      return
    }

    const now = new Date().toISOString()
    const saveOnboarding = database.transaction(() => {
      database.prepare('DELETE FROM member_prompt_answers WHERE user_id = ?').run(user.id)
      const insertAnswer = database.prepare(`
        INSERT INTO member_prompt_answers (user_id, question_id, answer, updated_at)
        VALUES (?, ?, ?, ?)
      `)
      for (const answer of answers) {
        insertAnswer.run(user.id, answer.questionId, answer.answer, now)
      }
      database
        .prepare('UPDATE users SET onboarding_complete = 1 WHERE id = ?')
        .run(user.id)
      recordMemberActivity(database, user.id, 'onboarding_completed', now)
    })
    saveOnboarding()

    const payload: OnboardingCompletionResponse = { onboardingComplete: true }
    response.status(200).json(payload)
  })

  app.get('/api/discover', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to discover members.' })
      return
    }
    if (!user.onboardingComplete) {
      response.status(403).json({ error: 'Complete your profile before exploring Discovery.' })
      return
    }

    const rawQuery = request.query.q
    if (rawQuery !== undefined && (typeof rawQuery !== 'string' || rawQuery.length > 100)) {
      response.status(400).json({ error: 'Search must be 100 characters or fewer.' })
      return
    }
    const query = typeof rawQuery === 'string' ? rawQuery.trim() : ''
    const searchValues = Array.from({ length: 8 }, () => query)
    const members = database
      .prepare(`
        SELECT users.id, users.display_name AS displayName, profiles.age, profiles.city, profiles.state,
          profiles.education, profiles.profession, profiles.languages, profiles.interests,
          profiles.bio
        FROM profiles
        JOIN users ON users.id = profiles.user_id
        WHERE profiles.discoverable = 1 AND users.id != ?
          AND NOT EXISTS (
            SELECT 1 FROM member_blocks
            WHERE (blocker_id = ? AND blocked_id = users.id)
              OR (blocker_id = users.id AND blocked_id = ?)
          )
          AND (
            ? = '' OR
            instr(lower(users.display_name), lower(?)) > 0 OR
            instr(lower(profiles.city), lower(?)) > 0 OR
            instr(lower(profiles.state), lower(?)) > 0 OR
            instr(lower(profiles.education), lower(?)) > 0 OR
            instr(lower(profiles.profession), lower(?)) > 0 OR
            instr(lower(profiles.languages), lower(?)) > 0 OR
            instr(lower(profiles.interests), lower(?)) > 0
          )
        ORDER BY profiles.updated_at DESC
        LIMIT 50
      `)
      .all(user.id, user.id, user.id, ...searchValues) as DiscoverableMember[]

    const payload: DiscoverableMembersResponse = { members }
    response.status(200).json(payload)
  })

  app.get('/api/blocks', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to manage blocked members.' })
      return
    }

    const members = database
      .prepare(`
        SELECT users.id, users.display_name AS displayName
        FROM member_blocks
        JOIN users ON users.id = member_blocks.blocked_id
        WHERE member_blocks.blocker_id = ?
        ORDER BY member_blocks.created_at DESC
      `)
      .all(user.id) as BlockedMember[]
    const payload: BlockedMembersResponse = { members }
    response.status(200).json(payload)
  })

  app.put('/api/blocks/:memberId', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to block a member.' })
      return
    }

    const memberId = request.params.memberId
    if (memberId === user.id) {
      response.status(400).json({ error: 'You cannot block your own account.' })
      return
    }

    const memberExists = database
      .prepare('SELECT id FROM users WHERE id = ?')
      .get(memberId)
    if (!memberExists) {
      response.status(404).json({ error: 'Member profile is unavailable.' })
      return
    }

    database
      .prepare(`
        INSERT OR IGNORE INTO member_blocks (blocker_id, blocked_id, created_at)
        VALUES (?, ?, ?)
      `)
      .run(user.id, memberId, new Date().toISOString())
    response.status(204).end()
  })

  app.delete('/api/blocks/:memberId', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to unblock a member.' })
      return
    }

    database
      .prepare('DELETE FROM member_blocks WHERE blocker_id = ? AND blocked_id = ?')
      .run(user.id, request.params.memberId)
    response.status(204).end()
  })

  app.post('/api/reports', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to report a member.' })
      return
    }

    if (
      !isRecord(request.body) ||
      typeof request.body.memberId !== 'string' ||
      !isReportReason(request.body.reason) ||
      (request.body.details !== undefined && typeof request.body.details !== 'string')
    ) {
      response.status(400).json({ error: 'Choose a report reason and try again.' })
      return
    }

    const details =
      typeof request.body.details === 'string' ? request.body.details.trim() : ''
    if (details.length > 1000) {
      response.status(400).json({ error: 'Report details must be 1,000 characters or fewer.' })
      return
    }

    const reportedMember = database
      .prepare(`
        SELECT users.id, users.display_name AS displayName
        FROM users
        JOIN profiles ON profiles.user_id = users.id
        WHERE users.id = ? AND profiles.discoverable = 1 AND users.id != ?
          AND NOT EXISTS (
            SELECT 1 FROM member_blocks
            WHERE (blocker_id = ? AND blocked_id = users.id)
              OR (blocker_id = users.id AND blocked_id = ?)
          )
      `)
      .get(request.body.memberId, user.id, user.id, user.id) as
      | { id: string; displayName: string }
      | undefined
    if (!reportedMember) {
      response.status(404).json({ error: 'This member is unavailable for reporting.' })
      return
    }

    const recentReports = database
      .prepare(`
        SELECT COUNT(*) AS count
        FROM member_reports
        WHERE reporter_id = ? AND created_at > ?
      `)
      .get(user.id, new Date(Date.now() - 60 * 60_000).toISOString()) as { count: number }
    if (recentReports.count >= 5) {
      response.status(429).json({ error: 'You have reached the hourly report limit. Try again later.' })
      return
    }

    const id = randomUUID()
    const createdAt = new Date().toISOString()
    database
      .prepare(`
        INSERT INTO member_reports
          (id, reporter_id, reported_user_id, reported_name, reason, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        user.id,
        reportedMember.id,
        reportedMember.displayName,
        request.body.reason,
        details,
        createdAt,
      )

    const payload: MemberReportResponse = {
      report: { id, status: 'pending', createdAt },
    }
    response.status(201).json(payload)
  })

  app.get('/api/moderation/reports', (request, response) => {
    const moderator = isModerator(request)
    if (!moderator) {
      response.status(403).json({ error: 'Moderator access is required.' })
      return
    }

    const rawStatus = request.query.status
    const allowedStatuses = ['pending', 'reviewed', 'action_taken', 'dismissed']
    if (
      rawStatus !== undefined &&
      (typeof rawStatus !== 'string' || !allowedStatuses.includes(rawStatus))
    ) {
      response.status(400).json({ error: 'Choose a valid moderation status.' })
      return
    }
    const status = typeof rawStatus === 'string' ? rawStatus : null
    const reports = database
      .prepare(`
        SELECT id, reported_name AS reportedName, reason, details, status, created_at AS createdAt
        FROM member_reports
        WHERE (? IS NULL OR status = ?)
        ORDER BY
          CASE status WHEN 'pending' THEN 0 WHEN 'reviewed' THEN 1 ELSE 2 END,
          created_at ASC
        LIMIT 100
      `)
      .all(status, status) as ModerationReport[]
    const payload: ModerationReportsResponse = { reports }
    response.status(200).json(payload)
  })

  app.get('/api/moderation/members', (request, response) => {
    const moderator = isModerator(request)
    if (!moderator) {
      response.status(403).json({ error: 'Moderator access is required.' })
      return
    }

    const rawQuery = request.query.q
    const rawPage = request.query.page
    if (
      (rawQuery !== undefined && (typeof rawQuery !== 'string' || rawQuery.length > 100)) ||
      (rawPage !== undefined && (typeof rawPage !== 'string' || !/^\d+$/.test(rawPage)))
    ) {
      response.status(400).json({ error: 'Check the member search and page number.' })
      return
    }
    const page = rawPage === undefined ? 1 : Number(rawPage)
    if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) {
      response.status(400).json({ error: 'Choose a valid member page.' })
      return
    }

    const query = typeof rawQuery === 'string' ? rawQuery.trim() : ''
    const memberRows = database
      .prepare(`
        SELECT users.id, users.email, users.display_name AS displayName,
          users.created_at AS createdAt, users.last_login_at AS lastLoginAt,
          users.email_verified_at IS NOT NULL AS emailVerified,
          users.age_verification_status AS ageVerificationStatus,
          users.onboarding_complete = 1 AS onboardingComplete,
          profiles.discoverable = 1 AS isDiscoverable,
          profiles.age, profiles.city, profiles.state, profiles.education,
          profiles.profession, profiles.languages, profiles.interests, profiles.bio
        FROM users
        JOIN profiles ON profiles.user_id = users.id
        WHERE (? = '' OR
          instr(lower(users.email), lower(?)) > 0 OR
          instr(lower(users.display_name), lower(?)) > 0 OR
          instr(lower(profiles.city), lower(?)) > 0 OR
          instr(lower(profiles.state), lower(?)) > 0)
        ORDER BY users.created_at DESC, users.id DESC
        LIMIT 51 OFFSET ?
      `)
      .all(query, query, query, query, query, (page - 1) * 50) as Array<{
        id: string
        email: string
        displayName: string
        createdAt: string
        lastLoginAt: string | null
        emailVerified: number
        ageVerificationStatus: AgeVerificationStatus
        onboardingComplete: number
        isDiscoverable: number
        age: number | null
        city: string
        state: string
        education: string
        profession: string
        languages: string
        interests: string
        bio: string
      }>
    const hasMore = memberRows.length > 50
    const members: ModerationMember[] = memberRows.slice(0, 50).map((row) => ({
      id: row.id,
      email: row.email,
      displayName: row.displayName,
      createdAt: row.createdAt,
      lastLoginAt: row.lastLoginAt,
      emailVerified: row.emailVerified === 1,
      ageVerificationStatus: row.ageVerificationStatus,
      onboardingComplete: row.onboardingComplete === 1,
      isDiscoverable: row.isDiscoverable === 1,
      profile: {
        age: row.age,
        city: row.city,
        state: row.state,
        education: row.education,
        profession: row.profession,
        languages: row.languages,
        interests: row.interests,
        bio: row.bio,
        visibility: 'private',
      },
    }))
    const memberIds = members.map(({ id }) => id)
    let activity: MemberActivityEvent[] = []
    if (memberIds.length > 0) {
      const placeholders = memberIds.map(() => '?').join(', ')
      activity = database
        .prepare(`
          SELECT member_activity.id, member_activity.user_id AS memberId,
            users.display_name AS memberName, member_activity.event_type AS eventType,
            member_activity.created_at AS createdAt
          FROM member_activity
          JOIN users ON users.id = member_activity.user_id
          WHERE member_activity.user_id IN (${placeholders})
          ORDER BY member_activity.created_at DESC
          LIMIT 200
        `)
        .all(...memberIds) as MemberActivityEvent[]
    }

    const payload: ModerationMembersResponse = { members, activity, page, hasMore }
    response.status(200).json(payload)
  })

  app.patch('/api/moderation/reports/:reportId', (request, response) => {
    const moderator = isModerator(request)
    if (!moderator) {
      response.status(403).json({ error: 'Moderator access is required.' })
      return
    }

    const allowedStatuses: ModerationReportStatus[] = [
      'reviewed',
      'action_taken',
      'dismissed',
    ]
    if (
      !isRecord(request.body) ||
      typeof request.body.status !== 'string' ||
      !allowedStatuses.includes(request.body.status as ModerationReportStatus)
    ) {
      response.status(400).json({ error: 'Choose a valid moderation action.' })
      return
    }

    const reportId = request.params.reportId
    const currentReport = database
      .prepare('SELECT status FROM member_reports WHERE id = ?')
      .get(reportId) as { status: ModerationReportStatus } | undefined
    if (!currentReport) {
      response.status(404).json({ error: 'Report not found.' })
      return
    }
    if (currentReport.status === 'action_taken' || currentReport.status === 'dismissed') {
      response.status(409).json({ error: 'This report has already been closed.' })
      return
    }

    const nextStatus = request.body.status as ModerationReportStatus
    const now = new Date().toISOString()
    const updateReport = database.transaction(() => {
      database
        .prepare('UPDATE member_reports SET status = ? WHERE id = ?')
        .run(nextStatus, reportId)
      database
        .prepare(`
          INSERT INTO moderation_actions
            (id, report_id, moderator_id, previous_status, new_status, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(randomUUID(), reportId, moderator.id, currentReport.status, nextStatus, now)
    })
    updateReport()

    const payload: ModerationReportStatusResponse = {
      report: { id: reportId, status: nextStatus },
    }
    response.status(200).json(payload)
  })

  app.put('/api/discoverability', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to update profile discovery.' })
      return
    }

    if (!isRecord(request.body) || typeof request.body.isDiscoverable !== 'boolean') {
      response.status(400).json({ error: 'Choose whether your profile can be discovered.' })
      return
    }
    if (request.body.isDiscoverable && !user.onboardingComplete) {
      response.status(403).json({ error: 'Complete your profile before enabling Discovery.' })
      return
    }

    const now = new Date().toISOString()
    database
      .prepare('UPDATE profiles SET discoverable = ?, updated_at = ? WHERE user_id = ?')
      .run(Number(request.body.isDiscoverable), now, user.id)
    if (user.isDiscoverable !== request.body.isDiscoverable) {
      recordMemberActivity(
        database,
        user.id,
        request.body.isDiscoverable ? 'discovery_enabled' : 'discovery_disabled',
        now,
      )
    }

    const payload: DiscoverabilityResponse = { isDiscoverable: request.body.isDiscoverable }
    response.status(200).json(payload)
  })

  app.put('/api/profile', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to continue.' })
      return
    }

    const profile = parseProfileInput(request.body)
    if (!profile) {
      response.status(400).json({ error: 'Check the profile fields and try again.' })
      return
    }

    database
      .prepare(`
        UPDATE profiles
        SET age = ?, city = ?, state = ?, education = ?, profession = ?, languages = ?,
          interests = ?, bio = ?, updated_at = ?
        WHERE user_id = ?
      `)
      .run(
        profile.age,
        profile.city,
        profile.state,
        profile.education,
        profile.profession,
        profile.languages,
        profile.interests,
        profile.bio,
        new Date().toISOString(),
        user.id,
      )
    recordMemberActivity(database, user.id, 'profile_updated', new Date().toISOString())

    const updatedUser = readMemberAccount(database, user.id)
    if (!updatedUser) {
      response.status(404).json({ error: 'Member profile not found.' })
      return
    }

    const payload: MemberProfileResponse = { profile: updatedUser.profile }
    response.status(200).json(payload)
  })

  app.get('/api/preferences', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to continue.' })
      return
    }

    const preferences = readPartnerPreferences(database, user.id)
    if (!preferences) {
      response.status(404).json({ error: 'Partner preferences not found.' })
      return
    }

    const payload: PartnerPreferencesResponse = { preferences }
    response.status(200).json(payload)
  })

  app.put('/api/preferences', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to continue.' })
      return
    }

    const preferences = parsePartnerPreferencesInput(request.body)
    if (!preferences) {
      response.status(400).json({ error: 'Check the age range and preference fields.' })
      return
    }

    database
      .prepare(`
        UPDATE partner_preferences
        SET age_min = ?, age_max = ?, locations = ?, education = ?, lifestyle = ?, updated_at = ?
        WHERE user_id = ?
      `)
      .run(
        preferences.ageMin,
        preferences.ageMax,
        preferences.locations,
        preferences.education,
        preferences.lifestyle,
        new Date().toISOString(),
        user.id,
      )

    const savedPreferences = readPartnerPreferences(database, user.id)
    if (!savedPreferences) {
      response.status(404).json({ error: 'Partner preferences not found.' })
      return
    }

    const payload: PartnerPreferencesResponse = { preferences: savedPreferences }
    response.status(200).json(payload)
  })

  app.delete('/api/account', (request, response) => {
    const user = readAuthenticatedAccount(database, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in to continue.' })
      return
    }

    database.prepare('DELETE FROM users WHERE id = ?').run(user.id)
    clearSessionCookie(response)
    response.status(204).end()
  })

  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'API endpoint not found' })
  })

  app.use(
    (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
      if (isRecord(error) && (error.status === 400 || error.status === 413)) {
        response.status(error.status).json({
          error: error.status === 413 ? 'Request body is too large.' : 'Request body is invalid.',
        })
        return
      }

      console.error('Unhandled API error', error)
      response.status(500).json({ error: 'Internal server error' })
    },
  )

  return app
}

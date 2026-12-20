import type {
  BlockedMember,
  BlockedMembersResponse,
  AgeVerificationStatus,
  DiscoverableMember,
  DiscoverableMembersResponse,
  DiscoverabilityResponse,
  MemberAccount,
  MemberProfile,
  MemberReportReason,
  MemberReportResponse,
  OnboardingAnswer,
  OnboardingCompletionResponse,
  ModerationReport,
  ModerationMember,
  ModerationMembersResponse,
  MemberActivityEvent,
  ModerationReportStatus,
  ModerationReportStatusResponse,
  ModerationReportsResponse,
  PartnerPreferences,
} from '../../shared/api.ts'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })

  const payload: unknown = response.status === 204 ? null : await response.json()
  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === 'string'
        ? payload.error
        : 'The request could not be completed.'
    throw new ApiError(message, response.status)
  }

  return payload
}

function isMemberProfile(value: unknown): value is MemberProfile {
  return (
    isRecord(value) &&
    (value.age === null ||
      (typeof value.age === 'number' && Number.isInteger(value.age) && value.age >= 18 && value.age <= 100)) &&
    typeof value.city === 'string' &&
    typeof value.state === 'string' &&
    typeof value.education === 'string' &&
    typeof value.profession === 'string' &&
    typeof value.languages === 'string' &&
    typeof value.interests === 'string' &&
    typeof value.bio === 'string' &&
    value.visibility === 'private'
  )
}

function readMemberAccount(payload: unknown): MemberAccount {
  if (
    !isRecord(payload) ||
    !isRecord(payload.user) ||
    typeof payload.user.id !== 'string' ||
    typeof payload.user.email !== 'string' ||
    typeof payload.user.displayName !== 'string' ||
    typeof payload.user.emailVerified !== 'boolean' ||
    typeof payload.user.onboardingComplete !== 'boolean' ||
    typeof payload.user.isModerator !== 'boolean' ||
    typeof payload.user.isDiscoverable !== 'boolean' ||
    !isMemberProfile(payload.user.profile)
  ) {
    throw new Error('The account API returned an invalid response.')
  }

  return {
    id: payload.user.id,
    email: payload.user.email,
    displayName: payload.user.displayName,
    emailVerified: payload.user.emailVerified,
    onboardingComplete: payload.user.onboardingComplete,
    isModerator: payload.user.isModerator,
    isDiscoverable: payload.user.isDiscoverable,
    profile: payload.user.profile,
  }
}

export async function registerAccount(input: {
  displayName: string
  email: string
  password: string
  isAdult: boolean
}): Promise<MemberAccount> {
  const payload = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return readMemberAccount(payload)
}

export async function loginAccount(input: {
  email: string
  password: string
}): Promise<MemberAccount> {
  const payload = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return readMemberAccount(payload)
}

export async function getCurrentAccount(): Promise<MemberAccount> {
  const payload = await request('/api/me')
  return readMemberAccount(payload)
}

export async function saveMemberProfile(profile: Omit<MemberProfile, 'visibility'>): Promise<MemberProfile> {
  const payload = await request('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  })

  if (!isRecord(payload) || !('profile' in payload) || !isMemberProfile(payload.profile)) {
    throw new Error('The profile API returned an invalid response.')
  }
  return payload.profile
}

export async function completeOnboarding(
  answers: OnboardingAnswer[],
): Promise<OnboardingCompletionResponse> {
  const payload = await request('/api/onboarding/complete', {
    method: 'POST',
    body: JSON.stringify({ answers }),
  })

  if (!isRecord(payload) || payload.onboardingComplete !== true) {
    throw new Error('The onboarding API returned an invalid response.')
  }
  return { onboardingComplete: true }
}

function isPartnerPreferences(value: unknown): value is PartnerPreferences {
  return (
    isRecord(value) &&
    typeof value.ageMin === 'number' &&
    typeof value.ageMax === 'number' &&
    typeof value.locations === 'string' &&
    typeof value.education === 'string' &&
    typeof value.lifestyle === 'string'
  )
}

export async function getPartnerPreferences(): Promise<PartnerPreferences> {
  const payload = await request('/api/preferences')
  if (!isRecord(payload) || !('preferences' in payload) || !isPartnerPreferences(payload.preferences)) {
    throw new Error('The preferences API returned an invalid response.')
  }
  return payload.preferences
}

export async function savePartnerPreferences(
  preferences: PartnerPreferences,
): Promise<PartnerPreferences> {
  const payload = await request('/api/preferences', {
    method: 'PUT',
    body: JSON.stringify(preferences),
  })

  if (!isRecord(payload) || !('preferences' in payload) || !isPartnerPreferences(payload.preferences)) {
    throw new Error('The preferences API returned an invalid response.')
  }
  return payload.preferences
}

function isDiscoverableMember(value: unknown): value is DiscoverableMember {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.displayName === 'string' &&
    (value.age === null ||
      (typeof value.age === 'number' && Number.isInteger(value.age) && value.age >= 18 && value.age <= 100)) &&
    typeof value.city === 'string' &&
    typeof value.state === 'string' &&
    typeof value.education === 'string' &&
    typeof value.profession === 'string' &&
    typeof value.languages === 'string' &&
    typeof value.interests === 'string' &&
    typeof value.bio === 'string'
  )
}

export async function getDiscoverableMembers(query = ''): Promise<DiscoverableMembersResponse> {
  const search = query ? `?q=${encodeURIComponent(query)}` : ''
  const payload = await request(`/api/discover${search}`)
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.members) ||
    !payload.members.every(isDiscoverableMember)
  ) {
    throw new Error('The discovery API returned an invalid response.')
  }
  return { members: payload.members }
}

export async function saveDiscoverability(
  isDiscoverable: boolean,
): Promise<DiscoverabilityResponse> {
  const payload = await request('/api/discoverability', {
    method: 'PUT',
    body: JSON.stringify({ isDiscoverable }),
  })

  if (!isRecord(payload) || typeof payload.isDiscoverable !== 'boolean') {
    throw new Error('The discovery settings API returned an invalid response.')
  }
  return { isDiscoverable: payload.isDiscoverable }
}

function isBlockedMember(value: unknown): value is BlockedMember {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.displayName === 'string'
  )
}

export async function getBlockedMembers(): Promise<BlockedMembersResponse> {
  const payload = await request('/api/blocks')
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.members) ||
    !payload.members.every(isBlockedMember)
  ) {
    throw new Error('The blocked members API returned an invalid response.')
  }
  return { members: payload.members }
}

export async function blockMember(memberId: string): Promise<void> {
  await request(`/api/blocks/${encodeURIComponent(memberId)}`, { method: 'PUT' })
}

export async function unblockMember(memberId: string): Promise<void> {
  await request(`/api/blocks/${encodeURIComponent(memberId)}`, { method: 'DELETE' })
}

export async function reportMember(
  memberId: string,
  reason: MemberReportReason,
  details: string,
): Promise<MemberReportResponse> {
  const payload = await request('/api/reports', {
    method: 'POST',
    body: JSON.stringify({ memberId, reason, details }),
  })

  if (
    !isRecord(payload) ||
    !isRecord(payload.report) ||
    typeof payload.report.id !== 'string' ||
    payload.report.status !== 'pending' ||
    typeof payload.report.createdAt !== 'string'
  ) {
    throw new Error('The reporting API returned an invalid response.')
  }
  return {
    report: {
      id: payload.report.id,
      status: 'pending',
      createdAt: payload.report.createdAt,
    },
  }
}

function isModerationReport(value: unknown): value is ModerationReport {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.reportedName === 'string' &&
    typeof value.reason === 'string' &&
    ['harassment', 'scam', 'inappropriate', 'fake_profile', 'other'].includes(value.reason) &&
    typeof value.details === 'string' &&
    typeof value.status === 'string' &&
    ['pending', 'reviewed', 'action_taken', 'dismissed'].includes(value.status) &&
    typeof value.createdAt === 'string'
  )
}

export async function getModerationReports(status?: ModerationReportStatus): Promise<ModerationReportsResponse> {
  const search = status ? `?status=${encodeURIComponent(status)}` : ''
  const payload = await request(`/api/moderation/reports${search}`)
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.reports) ||
    !payload.reports.every(isModerationReport)
  ) {
    throw new Error('The moderation API returned an invalid response.')
  }
  return { reports: payload.reports }
}

function isAgeVerificationStatus(value: unknown): value is AgeVerificationStatus {
  return ['not_started', 'pending', 'verified', 'failed'].includes(String(value))
}

function isModerationMember(value: unknown): value is ModerationMember {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    typeof value.displayName === 'string' &&
    typeof value.createdAt === 'string' &&
    (value.lastLoginAt === null || typeof value.lastLoginAt === 'string') &&
    typeof value.emailVerified === 'boolean' &&
    isAgeVerificationStatus(value.ageVerificationStatus) &&
    typeof value.onboardingComplete === 'boolean' &&
    typeof value.isDiscoverable === 'boolean' &&
    isMemberProfile(value.profile)
  )
}

function isMemberActivityEvent(value: unknown): value is MemberActivityEvent {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.memberId === 'string' &&
    typeof value.memberName === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.eventType === 'string' &&
    [
      'account_created',
      'sign_in',
      'profile_updated',
      'onboarding_completed',
      'discovery_enabled',
      'discovery_disabled',
    ].includes(value.eventType)
  )
}

export async function getModerationMembers(
  query = '',
  page = 1,
): Promise<ModerationMembersResponse> {
  const search = new URLSearchParams()
  if (query.trim()) {
    search.set('q', query.trim())
  }
  search.set('page', String(page))
  const payload = await request(`/api/moderation/members?${search.toString()}`)
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.members) ||
    !payload.members.every(isModerationMember) ||
    !Array.isArray(payload.activity) ||
    !payload.activity.every(isMemberActivityEvent) ||
    typeof payload.page !== 'number' ||
    typeof payload.hasMore !== 'boolean'
  ) {
    throw new Error('The member administration API returned an invalid response.')
  }
  return {
    members: payload.members,
    activity: payload.activity,
    page: payload.page,
    hasMore: payload.hasMore,
  }
}

export async function updateModerationReport(
  reportId: string,
  status: Exclude<ModerationReportStatus, 'pending'>,
): Promise<ModerationReportStatusResponse> {
  const payload = await request(`/api/moderation/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })

  if (
    !isRecord(payload) ||
    !isRecord(payload.report) ||
    typeof payload.report.id !== 'string' ||
    typeof payload.report.status !== 'string' ||
    !['pending', 'reviewed', 'action_taken', 'dismissed'].includes(payload.report.status)
  ) {
    throw new Error('The moderation API returned an invalid response.')
  }
  return {
    report: {
      id: payload.report.id,
      status: payload.report.status as ModerationReportStatus,
    },
  }
}

export async function logoutAccount(): Promise<void> {
  await request('/api/auth/logout', { method: 'POST' })
}

export async function deleteAccount(): Promise<void> {
  await request('/api/account', { method: 'DELETE' })
}

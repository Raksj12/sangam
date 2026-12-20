export interface MembershipPlan {
  id: string
  name: string
  description: string
  features: string[]
  featured: boolean
  actionLabel: string
}

export interface MembershipPlansResponse {
  plans: MembershipPlan[]
}

export interface MemberProfile {
  age: number | null
  city: string
  state: string
  education: string
  profession: string
  languages: string
  interests: string
  bio: string
  visibility: 'private'
}

export interface MemberAccount {
  id: string
  email: string
  displayName: string
  emailVerified: boolean
  onboardingComplete: boolean
  isModerator: boolean
  isDiscoverable: boolean
  profile: MemberProfile
}

export interface MemberAccountResponse {
  user: MemberAccount
}

export interface OnboardingAnswer {
  questionId: string
  answer: string
}

export interface OnboardingCompletionResponse {
  onboardingComplete: boolean
}

export interface MemberProfileResponse {
  profile: MemberProfile
}

export interface PartnerPreferences {
  ageMin: number
  ageMax: number
  locations: string
  education: string
  lifestyle: string
}

export interface PartnerPreferencesResponse {
  preferences: PartnerPreferences
}

export interface DiscoverableMember {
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
}

export interface DiscoverableMembersResponse {
  members: DiscoverableMember[]
}

export interface DiscoverabilityResponse {
  isDiscoverable: boolean
}

export interface BlockedMember {
  id: string
  displayName: string
}

export interface BlockedMembersResponse {
  members: BlockedMember[]
}

export type MemberReportReason =
  | 'harassment'
  | 'scam'
  | 'inappropriate'
  | 'fake_profile'
  | 'other'

export interface MemberReportResponse {
  report: {
    id: string
    status: 'pending'
    createdAt: string
  }
}

export type ModerationReportStatus =
  | 'pending'
  | 'reviewed'
  | 'action_taken'
  | 'dismissed'

export interface ModerationReport {
  id: string
  reportedName: string
  reason: MemberReportReason
  details: string
  status: ModerationReportStatus
  createdAt: string
}

export interface ModerationReportsResponse {
  reports: ModerationReport[]
}

export type AgeVerificationStatus = 'not_started' | 'pending' | 'verified' | 'failed'

export interface ModerationMember {
  id: string
  email: string
  displayName: string
  createdAt: string
  lastLoginAt: string | null
  emailVerified: boolean
  ageVerificationStatus: AgeVerificationStatus
  onboardingComplete: boolean
  isDiscoverable: boolean
  profile: MemberProfile
}

export type MemberActivityType =
  | 'account_created'
  | 'sign_in'
  | 'profile_updated'
  | 'onboarding_completed'
  | 'discovery_enabled'
  | 'discovery_disabled'

export interface MemberActivityEvent {
  id: string
  memberId: string
  memberName: string
  eventType: MemberActivityType
  createdAt: string
}

export interface ModerationMembersResponse {
  members: ModerationMember[]
  activity: MemberActivityEvent[]
  page: number
  hasMore: boolean
}

export interface ModerationReportStatusResponse {
  report: {
    id: string
    status: ModerationReportStatus
  }
}

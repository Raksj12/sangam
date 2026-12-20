import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, getModerationMembers } from '../api/account.ts'
import type { MemberActivityType, ModerationMember } from '../../shared/api.ts'

const verificationLabels = {
  not_started: 'Not started',
  pending: 'Pending',
  verified: 'Verified',
  failed: 'Not verified',
} as const

const activityLabels: Record<MemberActivityType, string> = {
  account_created: 'Account created',
  sign_in: 'Signed in',
  profile_updated: 'Profile updated',
  onboarding_completed: 'Onboarding completed',
  discovery_enabled: 'Enabled Discovery',
  discovery_disabled: 'Disabled Discovery',
}

function memberLocation(member: ModerationMember): string {
  return [member.profile.city, member.profile.state].filter(Boolean).join(', ')
}

export function AdminPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [members, setMembers] = useState<ModerationMember[]>([])
  const [activity, setActivity] = useState<Awaited<ReturnType<typeof getModerationMembers>>['activity']>([])
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    let active = true

    getModerationMembers(searchTerm, page)
      .then((result) => {
        if (active) {
          setMembers(result.members)
          setActivity(result.activity)
          setHasMore(result.hasMore)
          setIsLoading(false)
        }
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return
        }
        if (requestError instanceof ApiError && requestError.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        console.error('Unable to load member administration data', requestError)
        setError(
          requestError instanceof ApiError && requestError.status === 403
            ? 'Administrator access is not configured for this account. Configure SANGAM_MODERATOR_EMAILS on the API server.'
            : 'We could not load member accounts. Please try again.',
        )
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [loadAttempt, navigate, page, searchTerm])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const nextSearchTerm = query.trim()
    if (nextSearchTerm === searchTerm && page === 1) {
      retry()
      return
    }
    setIsLoading(true)
    setPage(1)
    setSearchTerm(nextSearchTerm)
  }

  function retry() {
    setError('')
    setIsLoading(true)
    setLoadAttempt((attempt) => attempt + 1)
  }

  return (
    <main className="member-page">
      <header className="member-header">
        <Link className="brand" to="/" aria-label="Sangam home">
          <span className="brand-mark" aria-hidden="true">s</span>
          <span>Sangam</span>
        </Link>
        <div className="member-header-actions">
          <Link className="button button-outline button-small" to="/member">My profile</Link>
          <Link className="button button-outline button-small" to="/moderation">Reports</Link>
        </div>
      </header>

      <section className="member-content admin-content">
        <p className="auth-eyebrow">Restricted staff tools</p>
        <h1>Member accounts</h1>
        <div className="private-banner" role="note">
          <span aria-hidden="true">!</span>
          <div>
            <strong>Access is restricted; account events are logged</strong>
            <p>
              This view excludes passwords, session tokens, ID images, and biometric data. Prompt answers remain private.
              Account events are limited to significant security and profile actions—not every page view or click.
            </p>
          </div>
        </div>

        <form className="admin-search-form" onSubmit={handleSearch} role="search">
          <label htmlFor="admin-member-search">Search by name, email, city, or state</label>
          <div>
            <input
              id="admin-member-search"
              maxLength={100}
              onChange={(event) => setQuery(event.currentTarget.value)}
              value={query}
            />
            <button className="button button-primary" type="submit">Search</button>
          </div>
        </form>

        {error && (
          <div className="discover-error" role="alert">
            <p className="auth-error">{error}</p>
            <button className="button button-outline" onClick={retry} type="button">Try again</button>
          </div>
        )}
        {isLoading && <p className="profile-loading" role="status">Loading member accounts…</p>}
        {!isLoading && !error && members.length === 0 && (
          <p className="discover-empty" role="status">No member accounts match this search.</p>
        )}

        {!isLoading && !error && members.length > 0 && (
          <>
            <div className="admin-member-list">
              {members.map((member) => (
                <article className="admin-member-card" key={member.id}>
                  <div className="admin-member-heading">
                    <div>
                      <h2>{member.displayName}</h2>
                      <p>{member.email}</p>
                    </div>
                    <span className={member.isDiscoverable ? 'admin-badge admin-badge-visible' : 'admin-badge'}>
                      {member.isDiscoverable ? 'Discoverable' : 'Private'}
                    </span>
                  </div>
                  <dl className="admin-member-details">
                    <div><dt>Created</dt><dd>{new Date(member.createdAt).toLocaleString()}</dd></div>
                    <div><dt>Last sign-in</dt><dd>{member.lastLoginAt ? new Date(member.lastLoginAt).toLocaleString() : 'No sign-in recorded'}</dd></div>
                    <div><dt>Email</dt><dd>{member.emailVerified ? 'Confirmed' : 'Unconfirmed'}</dd></div>
                    <div><dt>Age verification</dt><dd>{verificationLabels[member.ageVerificationStatus]}</dd></div>
                    <div><dt>Onboarding</dt><dd>{member.onboardingComplete ? 'Complete' : 'Incomplete'}</dd></div>
                    {member.profile.age !== null && <div><dt>Age</dt><dd>{member.profile.age}</dd></div>}
                    {memberLocation(member) && <div><dt>Location</dt><dd>{memberLocation(member)}</dd></div>}
                    {member.profile.education && <div><dt>Education</dt><dd>{member.profile.education}</dd></div>}
                    {member.profile.profession && <div><dt>Profession</dt><dd>{member.profile.profession}</dd></div>}
                    {member.profile.languages && <div><dt>Languages</dt><dd>{member.profile.languages.replaceAll(';', ',')}</dd></div>}
                    {member.profile.interests && <div><dt>Interests</dt><dd>{member.profile.interests}</dd></div>}
                    {member.profile.bio && <div className="admin-detail-wide"><dt>About</dt><dd>{member.profile.bio}</dd></div>}
                  </dl>
                </article>
              ))}
            </div>

            <nav className="admin-pagination" aria-label="Member account pages">
              <button
                className="button button-outline"
                disabled={page === 1}
                onClick={() => {
                  setIsLoading(true)
                  setPage((currentPage) => Math.max(1, currentPage - 1))
                }}
                type="button"
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                className="button button-outline"
                disabled={!hasMore}
                onClick={() => {
                  setIsLoading(true)
                  setPage((currentPage) => currentPage + 1)
                }}
                type="button"
              >
                Next
              </button>
            </nav>
          </>
        )}

        <section className="admin-activity-section">
          <h2>Account activity</h2>
          <p>Events for the accounts on this page.</p>
          {!isLoading && activity.length === 0 && <p className="discover-empty">No activity recorded yet.</p>}
          {activity.length > 0 && (
            <ol className="admin-activity-list">
              {activity.map((event) => (
                <li key={event.id}>
                  <strong>{event.memberName}</strong>
                  <span>{activityLabels[event.eventType]}</span>
                  <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </section>
    </main>
  )
}
